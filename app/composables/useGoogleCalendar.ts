import { ref, computed } from "vue";
import type { CalendarEvent } from "~/shared/types/calendar";
import { useEvents } from "./useEvents";

// Типы для iCal событий
interface ICalEvent {
  DTSTART?: string;
  DTEND?: string;
  DTSTART_PARAMS?: string;
  DTEND_PARAMS?: string;
  SUMMARY?: string;
  DESCRIPTION?: string;
  RRULE?: string;
  LOCATION?: string;
  UID?: string;
  [key: string]: unknown;
}

// Константы
const BATCH_SAVE_SIZE = 50;
const DEFAULT_EVENT_COLOR = "#3b82f6";
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^\d{2}:\d{2}$/;

// Парсинг iCal даты (вынесено для переиспользования)
const parseICalDate = (dateStr: string): Date => {
  // Формат: YYYYMMDD или YYYYMMDDTHHMMSS или YYYYMMDDTHHMMSSZ
  if (!dateStr || typeof dateStr !== "string") {
    return new Date();
  }

  try {
    const trimmed = dateStr.trim();
    if (trimmed.length < 8) {
      return new Date();
    }

    const year = parseInt(trimmed.substring(0, 4), 10);
    const month = parseInt(trimmed.substring(4, 6), 10) - 1;
    const day = parseInt(trimmed.substring(6, 8), 10);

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

    if (trimmed.length > 8 && trimmed.includes("T")) {
      const timePart = trimmed.substring(9);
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
  } catch {
    return new Date();
  }
};

// Форматирование времени в HH:mm
const formatTime = (date: Date): string => {
  return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
};

// Форматирование даты в YYYY-MM-DD
const formatDate = (date: Date): string => {
  const isoString = date.toISOString();
  return isoString.split("T")[0] || isoString.substring(0, 10);
};

// Декодирование escaped символов в iCal
const decodeICalValue = (value: string): string => {
  return value
    .replace(/\\n/g, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
};

// Парсинг RRULE для определения типа повторения
const parseRRule = (
  rrule: string,
): { type: "yearly" | "monthly"; interval: number } | null => {
  if (rrule.includes("FREQ=YEARLY")) {
    const intervalMatch = rrule.match(/INTERVAL=(\d+)/);
    const interval =
      intervalMatch && intervalMatch[1] ? parseInt(intervalMatch[1], 10) : 1;
    return {
      type: "yearly",
      interval,
    };
  }
  if (rrule.includes("FREQ=MONTHLY")) {
    const intervalMatch = rrule.match(/INTERVAL=(\d+)/);
    const interval =
      intervalMatch && intervalMatch[1] ? parseInt(intervalMatch[1], 10) : 1;
    return {
      type: "monthly",
      interval,
    };
  }
  return null;
};

export const useGoogleCalendar = () => {
  const { addEventWithoutSave, load, save } = useEvents();
  const isLoading = ref(false);

  // Парсинг iCal строки
  const parseICalString = (icalString: string): ICalEvent[] => {
    const events: ICalEvent[] = [];
    const lines = icalString.split(/\r\n|\n|\r/);

    let currentEvent: ICalEvent | null = null;
    let isInEvent = false;

    // Map для обработки ключей iCal (оптимизация производительности)
    const keyHandlers: Record<
      string,
      (event: ICalEvent, value: string, params: string[]) => void
    > = {
      DTSTART: (event, value, params) => {
        event.DTSTART = value;
        if (params.length > 0) {
          event.DTSTART_PARAMS = params.join(";");
        }
      },
      DTEND: (event, value, params) => {
        event.DTEND = value;
        if (params.length > 0) {
          event.DTEND_PARAMS = params.join(";");
        }
      },
      SUMMARY: (event, value) => {
        event.SUMMARY = value;
      },
      DESCRIPTION: (event, value) => {
        event.DESCRIPTION = decodeICalValue(value);
      },
      RRULE: (event, value) => {
        event.RRULE = value;
      },
      LOCATION: (event, value) => {
        event.LOCATION = value;
      },
      UID: (event, value) => {
        event.UID = value;
      },
    };

    for (let i = 0; i < lines.length; i++) {
      const currentLine = lines[i];
      if (!currentLine) continue;

      let line = currentLine.trim();

      // Обработка многострочных значений
      while (i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        if (!nextLine) break;
        if (!nextLine.startsWith(" ") && !nextLine.startsWith("\t")) break;

        i++;
        line += nextLine.trim();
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
          const [mainKey, ...params] = key.split(";");

          if (mainKey) {
            const handler = keyHandlers[mainKey];
            if (handler) {
              handler(currentEvent, value, params);
            }
          }
        }
      }
    }

    return events;
  };

  // Преобразование iCal события в формат приложения
  const convertICalEventToAppEvent = (
    icalEvent: ICalEvent,
  ): Omit<CalendarEvent, "id" | "createdAt" | "updatedAt"> => {
    if (!icalEvent.DTSTART) {
      throw new Error("Событие без даты начала");
    }

    const dtStart = icalEvent.DTSTART;
    const startDate = parseICalDate(dtStart);
    const isAllDay = dtStart && dtStart.length === 8;

    // Проверяем, что дата валидна
    if (isNaN(startDate.getTime())) {
      throw new Error("Некорректная дата начала");
    }

    const dateStr = formatDate(startDate);
    const timeStr = isAllDay ? undefined : formatTime(startDate);

    const descriptionText = (
      icalEvent.DESCRIPTION ||
      (icalEvent.LOCATION ? `📍 ${icalEvent.LOCATION}` : "")
    ).trim();

    const event: Omit<CalendarEvent, "id" | "createdAt" | "updatedAt"> = {
      title: (icalEvent.SUMMARY || "Без названия").trim(),
      date: dateStr,
      time: timeStr,
      description: descriptionText || undefined,
      color: DEFAULT_EVENT_COLOR,
    };

    // Обработка повторяющихся событий (RRULE)
    if (icalEvent.RRULE) {
      const recurrence = parseRRule(icalEvent.RRULE);
      if (recurrence) {
        event.recurrence = recurrence;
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
      for (let i = 0; i < icalStrings.length; i++) {
        const icalString = icalStrings[i];
        if (!icalString) continue;

        const icalEvents = parseICalString(icalString);

        onProgress?.(
          `Импорт событий (${i + 1}/${icalStrings.length})...`,
          60 + (i / icalStrings.length) * 30,
        );

        for (const icalEvent of icalEvents) {
          try {
            const event = convertICalEventToAppEvent(icalEvent);

            // Валидация события перед добавлением
            if (!event.title?.trim()) {
              throw new Error("Событие без названия");
            }
            if (!event.date || !DATE_REGEX.test(event.date)) {
              throw new Error(`Некорректная дата: ${event.date}`);
            }
            if (event.time && !TIME_REGEX.test(event.time)) {
              event.time = undefined;
            }

            // Добавляем событие БЕЗ сохранения (для ускорения)
            addEventWithoutSave(event);
            importedCount++;

            // Сохраняем батчами каждые N событий
            if (importedCount % BATCH_SAVE_SIZE === 0) {
              try {
                await save();
              } catch (saveError) {
                const errorMsg =
                  saveError instanceof Error
                    ? saveError.message
                    : String(saveError);

                // Если это ошибка квоты, прекращаем импорт
                if (
                  errorMsg.includes("QuotaExceeded") ||
                  errorMsg.includes("quota")
                ) {
                  throw new Error(
                    `Недостаточно места в хранилище для сохранения всех событий. Импортировано: ${importedCount}`,
                  );
                }
              }
            }
          } catch (error) {
            // Продолжаем импорт остальных событий при ошибке
            // Ошибки логируются, но не прерывают процесс
            console.warn(
              `Ошибка импорта события "${icalEvent.SUMMARY || "Без названия"}":`,
              error instanceof Error ? error.message : String(error),
            );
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
    } finally {
      isLoading.value = false;
    }
  };

  return {
    isLoading: computed(() => isLoading.value),
    importFromICalFile,
  };
};
