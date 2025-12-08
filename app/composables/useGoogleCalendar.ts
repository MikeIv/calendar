import { ref, computed } from "vue";
import type { CalendarEvent } from "~/shared/types/calendar";
import { useEvents } from "./useEvents";

export const useGoogleCalendar = () => {
  const { addEventWithoutSave, load, events, save } = useEvents();
  const isLoading = ref(false);

  // Парсинг iCal строки
  const parseICalString = (icalString: string): any[] => {
    const events: any[] = [];
    const lines = icalString.split(/\r\n|\n|\r/);

    let currentEvent: any = null;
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
            // Сохраняем параметры (например, TZID)
            if (params.length > 0) {
              currentEvent[mainKey + "_PARAMS"] = params.join(";");
            }
          } else if (mainKey === "SUMMARY") {
            currentEvent.SUMMARY = value;
          } else if (mainKey === "DESCRIPTION") {
            // Декодируем escaped символы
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
    icalEvent: any,
  ): Omit<CalendarEvent, "id" | "createdAt" | "updatedAt"> => {
    // Парсинг даты
    const parseICalDate = (dateStr: string): Date => {
      // Формат: YYYYMMDD или YYYYMMDDTHHMMSS или YYYYMMDDTHHMMSSZ
      if (!dateStr || typeof dateStr !== "string") {
        return new Date();
      }

      try {
        // Убираем возможные пробелы
        dateStr = dateStr.trim();

        // Проверяем минимальную длину
        if (dateStr.length < 8) {
          return new Date();
        }

        const year = parseInt(dateStr.substring(0, 4), 10);
        const month = parseInt(dateStr.substring(4, 6), 10) - 1;
        const day = parseInt(dateStr.substring(6, 8), 10);

        // Валидация даты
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

          // Валидация времени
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
      } catch (error) {
        return new Date();
      }
    };

    try {
      // Парсим дату начала с обработкой ошибок
      if (!icalEvent.DTSTART) {
        throw new Error("Событие без даты начала");
      }

      const startDate = parseICalDate(icalEvent.DTSTART);
      const isAllDay = icalEvent.DTSTART && icalEvent.DTSTART.length === 8;

      // Проверяем, что дата валидна
      if (isNaN(startDate.getTime())) {
        throw new Error("Некорректная дата начала");
      }

      // Форматируем дату в ISO формат (YYYY-MM-DD)
      const dateStr = startDate.toISOString().split("T")[0];

      // Форматируем время (HH:mm)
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
        color: "#3b82f6", // Синий по умолчанию для Google Calendar
      };

      return event;
    } catch (error) {
      throw error;
    }

    // Обработка повторяющихся событий (RRULE)
    if (icalEvent.RRULE) {
      const rrule = icalEvent.RRULE;

      if (rrule.includes("FREQ=YEARLY")) {
        event.recurrence = {
          type: "yearly",
          interval: 1,
        };
      } else if (rrule.includes("FREQ=MONTHLY")) {
        event.recurrence = {
          type: "monthly",
          interval: 1,
        };
      } else if (rrule.includes("FREQ=WEEKLY")) {
        // Пока не поддерживаем weekly в базовой версии
        // Можно расширить позже
      } else if (rrule.includes("FREQ=DAILY")) {
        // Пока не поддерживаем daily в базовой версии
      }
    }

    return event;
  };

  // Импорт из iCal файла (ZIP или ICS)
  const importFromICalFile = async (
    file: File,
    onProgress?: (message: string, percent: number) => void,
  ): Promise<number> => {
    if (!import.meta.client) {
      throw new Error("Импорт возможен только на клиенте");
    }

    isLoading.value = true;
    let importedCount = 0;
    const errors: Array<{ event: string; error: string }> = [];

    try {
      // Загружаем существующие события перед импортом
      onProgress?.("Загрузка существующих событий...", 10);
      await load();

      onProgress?.("Чтение файла...", 20);

      const icalStrings: string[] = [];

      if (file.name.endsWith(".zip")) {
        // Динамический импорт JSZip только на клиенте
        const JSZip = (await import("jszip")).default;

        // Обработка ZIP файла
        const zip = new JSZip();
        const zipContent = await zip.loadAsync(file);

        onProgress?.("Распаковка архива...", 40);

        // Поиск всех .ics файлов в архиве
        const icsFiles: string[] = [];
        zipContent.forEach((relativePath, zipEntry) => {
          if (relativePath.endsWith(".ics") && !zipEntry.dir) {
            icsFiles.push(relativePath);
          }
        });

        onProgress?.(`Найдено ${icsFiles.length} календарей...`, 50);

        // Читаем все .ics файлы
        for (const icsPath of icsFiles) {
          const content = await zipContent.file(icsPath)?.async("string");
          if (content) {
            icalStrings.push(content);
          }
        }
      } else if (file.name.endsWith(".ics") || file.name.endsWith(".ical")) {
        // Обработка одиночного ICS файла
        const content = await file.text();
        icalStrings.push(content);
      } else {
        throw new Error(
          "Неподдерживаемый формат файла. Используйте .zip, .ics или .ical",
        );
      }

      onProgress?.("Парсинг событий...", 60);

      // Парсим и импортируем события из всех календарей
      let totalEvents = 0;
      for (let i = 0; i < icalStrings.length; i++) {
        const icalString = icalStrings[i];
        const icalEvents = parseICalString(icalString);
        totalEvents += icalEvents.length;

        onProgress?.(
          `Импорт событий (${i + 1}/${icalStrings.length})...`,
          60 + (i / icalStrings.length) * 30,
        );

        for (let j = 0; j < icalEvents.length; j++) {
          const icalEvent = icalEvents[j];
          try {
            const event = convertICalEventToAppEvent(icalEvent);

            // Валидация события перед добавлением
            if (!event.title || !event.title.trim()) {
              throw new Error("Событие без названия");
            }
            if (!event.date || !event.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
              throw new Error(`Некорректная дата: ${event.date}`);
            }
            if (event.time && !event.time.match(/^\d{2}:\d{2}$/)) {
              event.time = undefined;
            }

            // Добавляем событие БЕЗ сохранения (для ускорения)
            addEventWithoutSave(event);
            importedCount++;

            // Сохраняем батчами каждые 50 событий
            if (importedCount % 50 === 0) {
              try {
                await save();
              } catch (saveError) {
                const errorMsg =
                  saveError instanceof Error
                    ? saveError.message
                    : String(saveError);

                // Если это ошибка квоты или критическая ошибка, прекращаем импорт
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
            // Продолжаем импорт остальных событий
          }
        }
      }

      // Финальное сохранение всех оставшихся событий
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
    } catch (error) {
      throw error;
    } finally {
      isLoading.value = false;
    }
  };

  return {
    isLoading: computed(() => isLoading.value),
    importFromICalFile,
  };
};
