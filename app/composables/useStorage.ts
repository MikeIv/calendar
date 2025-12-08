import localforage from "localforage";
import type { CalendarEvent } from "~/shared/types/calendar";

const STORAGE_KEY = "calendar-events";
const STORAGE_VERSION = 1;

// Глобальный экземпляр localforage (инициализируется один раз)
let storageInstance: typeof localforage | null = null;

const getStorageInstance = () => {
  if (!storageInstance) {
    storageInstance = localforage.createInstance({
      name: "MobileCalendar",
      storeName: "events",
      description: "Хранилище событий календаря",
      driver: [
        localforage.INDEXEDDB,
        localforage.WEBSQL,
        localforage.LOCALSTORAGE,
      ],
    });
  }
  return storageInstance;
};

export const useStorage = () => {
  const storage = getStorageInstance();

  const loadEvents = async (): Promise<CalendarEvent[]> => {
    try {
      const data = await storage.getItem<{
        version: number;
        events: CalendarEvent[];
      }>(STORAGE_KEY);

      if (!data) {
        return [];
      }

      // Проверка версии для миграций
      if (data.version !== STORAGE_VERSION) {
        // Здесь можно добавить логику миграции
      }

      return data.events || [];
    } catch (error) {
      console.error("Ошибка загрузки событий из localforage:", error);
      return [];
    }
  };

  // Валидация события
  const validateEvent = (event: any, index: number): event is CalendarEvent => {
    const errors: string[] = [];

    if (!event) {
      errors.push("Событие пустое или undefined");
      return false;
    }

    if (!event.id || typeof event.id !== "string") {
      errors.push("Отсутствует или некорректный ID");
    }

    if (
      !event.title ||
      typeof event.title !== "string" ||
      !event.title.trim()
    ) {
      errors.push("Отсутствует или пустое название");
    }

    if (
      !event.date ||
      typeof event.date !== "string" ||
      !event.date.match(/^\d{4}-\d{2}-\d{2}$/)
    ) {
      errors.push(`Некорректная дата: ${event.date}`);
    }

    if (
      event.time &&
      (typeof event.time !== "string" || !event.time.match(/^\d{2}:\d{2}$/))
    ) {
      errors.push(`Некорректное время: ${event.time}`);
    }

    if (
      !event.color ||
      typeof event.color !== "string" ||
      !event.color.match(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    ) {
      errors.push(`Некорректный цвет: ${event.color}`);
    }

    if (!event.createdAt || typeof event.createdAt !== "string") {
      errors.push("Отсутствует дата создания");
    }

    if (!event.updatedAt || typeof event.updatedAt !== "string") {
      errors.push("Отсутствует дата обновления");
    }

    if (errors.length > 0) {
      return false;
    }

    return true;
  };

  const saveEvents = async (events: CalendarEvent[]): Promise<boolean> => {
    try {
      // Очистка и валидация событий
      const validEvents: CalendarEvent[] = [];

      for (let i = 0; i < events.length; i++) {
        const event = events[i];

        // Пропускаем пустые события
        if (!event || typeof event !== "object") {
          continue;
        }

        // Критические поля, без которых событие не может быть сохранено
        if (!event.id || typeof event.id !== "string") {
          continue;
        }

        if (!event.date || typeof event.date !== "string") {
          continue;
        }

        // Исправляем и очищаем данные
        const cleanedEvent: CalendarEvent = {
          id: event.id,
          title:
            (event.title && typeof event.title === "string"
              ? event.title.trim()
              : "Без названия") || "Без названия",
          date: event.date,
          time:
            event.time &&
            typeof event.time === "string" &&
            event.time.match(/^\d{2}:\d{2}$/)
              ? event.time
              : undefined,
          description:
            event.description && typeof event.description === "string"
              ? event.description.trim()
              : undefined,
          color:
            event.color &&
            typeof event.color === "string" &&
            event.color.match(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
              ? event.color
              : "#3b82f6",
          createdAt:
            event.createdAt && typeof event.createdAt === "string"
              ? event.createdAt
              : new Date().toISOString(),
          updatedAt:
            event.updatedAt && typeof event.updatedAt === "string"
              ? event.updatedAt
              : new Date().toISOString(),
          recurrence: event.recurrence || undefined,
        };

        // Финальная валидация даты
        if (!cleanedEvent.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
          continue;
        }

        validEvents.push(cleanedEvent);
      }

      // Удаляем дубликаты по ID
      const uniqueEventsMap = new Map<string, CalendarEvent>();
      for (const event of validEvents) {
        if (!uniqueEventsMap.has(event.id)) {
          uniqueEventsMap.set(event.id, event);
        }
      }

      const finalEvents = Array.from(uniqueEventsMap.values());

      const dataToSave = {
        version: STORAGE_VERSION,
        events: finalEvents,
      };

      // Проверка возможности сериализации
      try {
        JSON.stringify(dataToSave);
      } catch (serializeError) {
        throw new Error(
          "Ошибка сериализации данных: " +
            (serializeError instanceof Error
              ? serializeError.message
              : String(serializeError)),
        );
      }

      // Попытка сохранения с таймаутом
      await Promise.race([
        storage.setItem(STORAGE_KEY, dataToSave),
        new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error("Таймаут сохранения (30 секунд)")),
            30000,
          ),
        ),
      ]);

      // Проверяем, что данные действительно сохранились
      const verification = await storage.getItem<{
        version: number;
        events: CalendarEvent[];
      }>(STORAGE_KEY);
      if (!verification) {
        return false;
      }

      return true;
    } catch (error) {
      console.error("Ошибка сохранения событий в localforage:", error);
      return false;
    }
  };

  const clearStorage = async (): Promise<boolean> => {
    try {
      await storage.removeItem(STORAGE_KEY);
      return true;
    } catch (error) {
      console.error("Ошибка очистки хранилища:", error);
      return false;
    }
  };

  return {
    loadEvents,
    saveEvents,
    clearStorage,
  };
};
