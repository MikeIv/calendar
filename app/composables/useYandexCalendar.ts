import { ref, computed } from "vue";
import type { CalendarEvent } from "~/shared/types/calendar";
import { useEvents } from "./useEvents";

export const useYandexCalendar = () => {
  const { addEventWithoutSave, load, save } = useEvents();
  const isLoading = ref(false);

  // Парсинг iCal строки (переиспользуем логику из useGoogleCalendar)
  const parseICalString = (
    icalString: string,
  ): Array<Record<string, string>> => {
    const events: Array<Record<string, string>> = [];
    const lines = icalString.split(/\r\n|\n|\r/);

    let currentEvent: Record<string, string> | null = null;
    let isInEvent = false;

    for (let i = 0; i < lines.length; i++) {
      let line = lines[i].trim();

      // Обработка многострочных значений
      while (
        i + 1 < lines.length &&
        (lines[i + 1].startsWith(" ") || lines[i + 1].startsWith("\t"))
      ) {
        i++;
        line += lines[i].trim();
      }

      if (line === "BEGIN:VEVENT") {
        isInEvent = true;
        currentEvent = {};
      } else if (line === "END:VEVENT" && isInEvent) {
        isInEvent = false;
        if (currentEvent) {
          events.push(currentEvent);
          currentEvent = null;
        }
      } else if (isInEvent && currentEvent) {
        const colonIndex = line.indexOf(":");
        if (colonIndex > 0) {
          const key = line.substring(0, colonIndex);
          const value = line.substring(colonIndex + 1);

          // Парсинг ключа и параметров
          const [mainKey, ...params] = key.split(";");

          if (mainKey === "DTSTART" || mainKey === "DTEND") {
            currentEvent[mainKey] = value;
            if (params.length > 0) {
              currentEvent[mainKey + "_PARAMS"] = params.join(";");
            }
          } else if (mainKey === "SUMMARY") {
            currentEvent.SUMMARY = value;
          } else if (mainKey === "DESCRIPTION") {
            currentEvent.DESCRIPTION = value
              .replace(/\\n/g, "\n")
              .replace(/\\,/g, ",")
              .replace(/\\;/g, ";")
              .replace(/\\\\/g, "\\");
          } else if (mainKey === "RRULE") {
            currentEvent.RRULE = value;
          } else if (mainKey === "LOCATION") {
            currentEvent.LOCATION = value;
          } else if (mainKey === "UID") {
            currentEvent.UID = value;
          }
        }
      }
    }

    return events;
  };

  // Преобразование iCal события в формат приложения
  const convertICalEventToAppEvent = (
    icalEvent: Record<string, string>,
  ): Omit<CalendarEvent, "id" | "createdAt" | "updatedAt"> => {
    const parseICalDate = (dateStr: string): Date => {
      if (!dateStr || typeof dateStr !== "string") {
        return new Date();
      }

      try {
        dateStr = dateStr.trim();

        if (dateStr.length < 8) {
          return new Date();
        }

        const year = parseInt(dateStr.substring(0, 4), 10);
        const month = parseInt(dateStr.substring(4, 6), 10) - 1;
        const day = parseInt(dateStr.substring(6, 8), 10);

        if (
          isNaN(year) ||
          isNaN(month) ||
          isNaN(day) ||
          year < 1900 ||
          year > 2100 ||
          month < 0 ||
          month > 11 ||
          day < 1 ||
          day > 31
        ) {
          return new Date();
        }

        if (dateStr.length > 8 && dateStr.includes("T")) {
          const timePart = dateStr.substring(9);
          const hour =
            timePart.length >= 2 ? parseInt(timePart.substring(0, 2), 10) : 0;
          const minute =
            timePart.length >= 4 ? parseInt(timePart.substring(2, 4), 10) : 0;
          const second =
            timePart.length >= 6 ? parseInt(timePart.substring(4, 6), 10) : 0;

          if (
            isNaN(hour) ||
            isNaN(minute) ||
            hour < 0 ||
            hour > 23 ||
            minute < 0 ||
            minute > 59
          ) {
            return new Date(year, month, day);
          }

          return new Date(year, month, day, hour, minute, second);
        }

        return new Date(year, month, day);
      } catch {
        return new Date();
      }
    };

    try {
      if (!icalEvent.DTSTART) {
        throw new Error("Событие без даты начала");
      }

      const startDate = parseICalDate(icalEvent.DTSTART);
      const isAllDay = icalEvent.DTSTART && icalEvent.DTSTART.length === 8;

      if (isNaN(startDate.getTime())) {
        throw new Error("Некорректная дата начала");
      }

      const dateStr = startDate.toISOString().split("T")[0];

      let timeStr: string | undefined = undefined;
      if (!isAllDay) {
        const hours = startDate.getHours().toString().padStart(2, "0");
        const minutes = startDate.getMinutes().toString().padStart(2, "0");
        timeStr = `${hours}:${minutes}`;
      }

      const event: Omit<CalendarEvent, "id" | "createdAt" | "updatedAt"> = {
        title: (icalEvent.SUMMARY || "Без названия").trim(),
        date: dateStr,
        time: timeStr,
        description: (
          icalEvent.DESCRIPTION ||
          (icalEvent.LOCATION ? `📍 ${icalEvent.LOCATION}` : "")
        ).trim(),
        color: "#ffcc00", // Желтый по умолчанию для Яндекс календаря
      };

      return event;
    } catch {
      throw new Error("Ошибка преобразования события");
    }
  };

  // Импорт из Яндекс календаря через CalDAV
  const importFromCalDAV = async (
    caldavUrl: string,
    username?: string,
    password?: string,
    onProgress?: (message: string, percent: number) => void,
  ): Promise<number> => {
    if (!import.meta.client) {
      throw new Error("Импорт возможен только на клиенте");
    }

    isLoading.value = true;
    let importedCount = 0;
    const errors: Array<{ event: string; error: string }> = [];

    try {
      onProgress?.("Загрузка существующих событий...", 10);
      await load();

      onProgress?.("Подключение к CalDAV...", 20);

      // Настройка заголовков и аутентификации
      const authHeaders: HeadersInit = {};
      if (username && password) {
        const credentials = btoa(`${username}:${password}`);
        authHeaders["Authorization"] = `Basic ${credentials}`;
      }

      // Сначала пробуем простой GET запрос (для публичных календарей)
      const icalData: string[] = [];
      let xmlText = "";

      // Пробуем разные варианты URL
      const urlVariants: string[] = [caldavUrl];

      // Если URL заканчивается на /, пробуем добавить .ics
      if (caldavUrl.endsWith("/")) {
        urlVariants.push(caldavUrl + ".ics");
      } else if (!caldavUrl.endsWith(".ics")) {
        urlVariants.push(caldavUrl + "/.ics");
      }

      // Также пробуем без последнего слэша
      if (caldavUrl.endsWith("/")) {
        urlVariants.push(caldavUrl.slice(0, -1));
      }

      let successfulUrl = "";

      // Пробуем GET запрос для каждого варианта URL
      for (const testUrl of urlVariants) {
        if (successfulUrl) break; // Если уже нашли рабочий URL, прекращаем

        onProgress?.("Отправка GET запроса...", 30);

        try {
          const getResponse = await fetch(testUrl, {
            method: "GET",
            headers: authHeaders,
            mode: "cors", // Явно указываем CORS
          });

          if (getResponse.ok) {
            const responseText = await getResponse.text();

            // Проверяем, является ли ответ iCal форматом
            if (
              responseText.includes("BEGIN:VCALENDAR") ||
              responseText.includes("BEGIN:VEVENT")
            ) {
              icalData.push(responseText);
              successfulUrl = testUrl;
              onProgress?.("Обработка данных...", 50);
              break; // Успешно получили данные, прекращаем перебор
            } else {
              // Возможно, это XML ответ
              xmlText = responseText;
            }
          } else {
            if (testUrl === urlVariants[urlVariants.length - 1]) {
              // Последний вариант, сохраняем текст ошибки
              xmlText = await getResponse.text().catch(() => "");
            }
          }
        } catch (getError) {
          const errorMsg =
            getError instanceof Error ? getError.message : String(getError);

          // Если это CORS ошибка, выводим более понятное сообщение
          if (
            errorMsg.includes("CORS") ||
            errorMsg.includes("Failed to fetch") ||
            errorMsg.includes("NetworkError")
          ) {
            if (testUrl === urlVariants[urlVariants.length - 1]) {
              // Это последний вариант, выбрасываем ошибку
              throw new Error(
                "Ошибка CORS: браузер блокирует запрос к CalDAV серверу. Для работы с CalDAV из браузера требуется серверный прокси или настройка CORS на стороне сервера.",
              );
            }
          }
        }
      }

      // Если GET не дал результата, пробуем CalDAV REPORT
      if (icalData.length === 0) {
        onProgress?.("Отправка REPORT запроса...", 35);

        try {
          const reportBody = `<?xml version="1.0" encoding="utf-8" ?>
<C:calendar-query xmlns:D="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav">
  <D:prop>
    <D:getetag/>
    <C:calendar-data/>
  </D:prop>
  <C:filter>
    <C:comp-filter name="VCALENDAR">
      <C:comp-filter name="VEVENT">
        <C:time-range start="2020-01-01T00:00:00Z" end="2030-12-31T23:59:59Z"/>
      </C:comp-filter>
    </C:comp-filter>
  </C:filter>
</C:calendar-query>`;

          const reportHeaders: HeadersInit = {
            "Content-Type": "application/xml; charset=utf-8",
            Depth: "1",
            ...authHeaders,
          };

          const reportResponse = await fetch(caldavUrl, {
            method: "REPORT",
            headers: reportHeaders,
            body: reportBody,
            mode: "cors",
          });

          if (reportResponse.ok) {
            xmlText = await reportResponse.text();
          } else {
            if (reportResponse.status === 401) {
              throw new Error(
                "Ошибка аутентификации. Проверьте логин и пароль.",
              );
            } else if (reportResponse.status === 403) {
              throw new Error(
                "Доступ запрещен. Проверьте права доступа к календарю.",
              );
            } else if (reportResponse.status === 404) {
              throw new Error("Календарь не найден. Проверьте URL.");
            } else {
              throw new Error(
                `Ошибка CalDAV запроса: ${reportResponse.status} ${reportResponse.statusText}`,
              );
            }
          }
        } catch (reportError) {
          // Если REPORT тоже не работает, проверяем, может быть это CORS проблема
          if (
            reportError instanceof TypeError &&
            reportError.message.includes("fetch")
          ) {
            throw new Error(
              "Ошибка CORS: браузер блокирует запрос к CalDAV серверу. Попробуйте использовать прокси или серверную часть приложения.",
            );
          }
          throw reportError;
        }
      }

      // Парсим XML ответ, если есть
      if (icalData.length === 0 && xmlText) {
        onProgress?.("Обработка данных...", 50);

        // Ищем все calendar-data элементы в XML
        const calendarDataRegex =
          /<C:calendar-data[^>]*>(.*?)<\/C:calendar-data>/gs;
        let match;

        while ((match = calendarDataRegex.exec(xmlText)) !== null) {
          let icalContent = match[1];
          // Декодируем XML entities
          icalContent = icalContent
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&#x0A;/g, "\n")
            .replace(/&#x0D;/g, "\r")
            .replace(/&#x20;/g, " ");

          if (icalContent.trim()) {
            icalData.push(icalContent);
          }
        }

        // Если не нашли calendar-data, проверяем, может быть ответ уже в формате iCal
        if (icalData.length === 0) {
          if (
            xmlText.includes("BEGIN:VCALENDAR") ||
            xmlText.includes("BEGIN:VEVENT")
          ) {
            icalData.push(xmlText);
          }
        }
      }

      if (icalData.length === 0) {
        throw new Error(
          "Не удалось получить данные календаря. Проверьте URL и права доступа.",
        );
      }

      onProgress?.("Парсинг событий...", 60);

      // Парсим и импортируем события
      for (let i = 0; i < icalData.length; i++) {
        const icalString = icalData[i];
        const icalEvents = parseICalString(icalString);

        onProgress?.(
          `Импорт событий (${i + 1}/${icalData.length})...`,
          60 + (i / icalData.length) * 30,
        );

        for (let j = 0; j < icalEvents.length; j++) {
          const icalEvent = icalEvents[j];
          try {
            const event = convertICalEventToAppEvent(icalEvent);

            if (!event.title || !event.title.trim()) {
              throw new Error("Событие без названия");
            }
            if (!event.date || !event.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
              throw new Error(`Некорректная дата: ${event.date}`);
            }
            if (event.time && !event.time.match(/^\d{2}:\d{2}$/)) {
              event.time = undefined;
            }

            addEventWithoutSave(event);
            importedCount++;

            if (importedCount % 50 === 0) {
              try {
                await save();
              } catch (saveError) {
                const errorMsg =
                  saveError instanceof Error
                    ? saveError.message
                    : String(saveError);

                if (
                  errorMsg.includes("QuotaExceeded") ||
                  errorMsg.includes("quota")
                ) {
                  throw new Error(
                    "Недостаточно места в хранилище для сохранения всех событий. Импортировано: " +
                      importedCount,
                  );
                }
              }
            }
          } catch (error) {
            const errorMsg =
              error instanceof Error ? error.message : String(error);
            const eventTitle = icalEvent.SUMMARY || "Без названия";

            errors.push({
              event: eventTitle,
              error: errorMsg,
            });
          }
        }
      }

      // Финальное сохранение
      try {
        await save();
      } catch (saveError) {
        throw new Error(
          "Не удалось сохранить импортированные события: " +
            (saveError instanceof Error
              ? saveError.message
              : String(saveError)),
        );
      }

      onProgress?.("Завершение...", 95);

      return importedCount;
    } finally {
      isLoading.value = false;
    }
  };

  return {
    isLoading: computed(() => isLoading.value),
    importFromCalDAV,
  };
};
