import { ref, computed } from "vue";
import type { CalendarEvent } from "~/shared/types/calendar";
import { useEvents } from "./useEvents";

const YANDEX_DISK_API_BASE = "https://cloud-api.yandex.net/v1/disk";

export const useYandexDisk = () => {
  const eventsStore = useEvents();
  const { save } = eventsStore;
  const isAuthorized = ref(false);
  const accessToken = ref<string | null>(null);
  const isLoading = ref(false);

  // Инициализация токена из хранилища
  const init = async () => {
    if (import.meta.client) {
      const token = localStorage.getItem("yandex_disk_token");
      if (token) {
        accessToken.value = token;
        isAuthorized.value = true;
      }
    }
  };

  // Авторизация через OAuth
  const authorize = async (): Promise<string> => {
    const config = useRuntimeConfig();
    const clientId = config.public.yandexClientId || "";
    const redirectUri =
      config.public.yandexRedirectUri ||
      "http://localhost:3000/auth/yandex/callback";

    if (!clientId) {
      throw new Error(
        "Yandex Client ID не настроен. Создайте файл .env с NUXT_PUBLIC_YANDEX_CLIENT_ID",
      );
    }

    const authUrl = `https://oauth.yandex.ru/authorize?response_type=token&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}`;

    return authUrl;
  };

  // Сохранение токена
  const setToken = (token: string) => {
    accessToken.value = token;
    isAuthorized.value = true;
    if (import.meta.client) {
      localStorage.setItem("yandex_disk_token", token);
    }
  };

  // Экспорт данных на Яндекс Диск
  const exportToDisk = async (): Promise<boolean> => {
    if (!accessToken.value) {
      throw new Error("Не авторизован. Пожалуйста, авторизуйтесь сначала.");
    }

    isLoading.value = true;
    try {
      const data = {
        events: eventsStore.events.value,
        exportedAt: new Date().toISOString(),
      };

      // Создаем файл на Яндекс Диске
      const fileName = `calendar-backup-${new Date().toISOString().split("T")[0]}.json`;
      const fileContent = JSON.stringify(data, null, 2);

      // Получаем URL для загрузки
      const uploadUrlResponse = await fetch(
        `${YANDEX_DISK_API_BASE}/resources/upload?path=/${fileName}&overwrite=true`,
        {
          headers: {
            Authorization: `OAuth ${accessToken.value}`,
          },
        },
      );

      if (!uploadUrlResponse.ok) {
        const errorData = await uploadUrlResponse.json().catch(() => ({}));
        const errorMessage =
          errorData.message ||
          errorData.description ||
          `HTTP ${uploadUrlResponse.status}: ${uploadUrlResponse.statusText}`;
        throw new Error(`Ошибка получения URL для загрузки: ${errorMessage}`);
      }

      const { href } = await uploadUrlResponse.json();

      if (!href) {
        throw new Error("URL для загрузки не получен от API");
      }

      // Загружаем файл
      const uploadResponse = await fetch(href, {
        method: "PUT",
        body: fileContent,
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!uploadResponse.ok) {
        const errorText = await uploadResponse.text().catch(() => "");
        throw new Error(
          `Ошибка загрузки файла: HTTP ${uploadResponse.status} ${uploadResponse.statusText}${errorText ? ` - ${errorText}` : ""}`,
        );
      }

      return true;
    } catch (error) {
      console.error("Ошибка экспорта на Яндекс Диск:", error);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new Error(`Не удалось экспортировать данные: ${errorMessage}`);
    } finally {
      isLoading.value = false;
    }
  };

  // Импорт данных с Яндекс Диска
  const importFromDisk = async (fileName: string): Promise<boolean> => {
    if (!accessToken.value) {
      throw new Error("Не авторизован. Пожалуйста, авторизуйтесь сначала.");
    }

    if (!fileName || fileName.trim() === "") {
      throw new Error("Имя файла не указано");
    }

    isLoading.value = true;
    try {
      // Убираем начальный слэш, если есть
      const cleanFileName = fileName.startsWith("/")
        ? fileName.substring(1)
        : fileName;

      // Получаем URL для скачивания
      const downloadUrlResponse = await fetch(
        `${YANDEX_DISK_API_BASE}/resources/download?path=/${cleanFileName}`,
        {
          headers: {
            Authorization: `OAuth ${accessToken.value}`,
          },
        },
      );

      if (!downloadUrlResponse.ok) {
        const errorData = await downloadUrlResponse.json().catch(() => ({}));
        const errorMessage =
          errorData.message ||
          errorData.description ||
          `HTTP ${downloadUrlResponse.status}: ${downloadUrlResponse.statusText}`;

        if (downloadUrlResponse.status === 404) {
          throw new Error(`Файл "${cleanFileName}" не найден на Яндекс Диске`);
        } else if (downloadUrlResponse.status === 403) {
          throw new Error(
            `Нет доступа к файлу "${cleanFileName}". Проверьте права доступа.`,
          );
        }

        throw new Error(`Ошибка получения URL для скачивания: ${errorMessage}`);
      }

      const { href } = await downloadUrlResponse.json();

      if (!href) {
        throw new Error("URL для скачивания не получен от API");
      }

      // Скачиваем файл
      const fileResponse = await fetch(href);
      if (!fileResponse.ok) {
        throw new Error(
          `Ошибка скачивания файла: HTTP ${fileResponse.status} ${fileResponse.statusText}`,
        );
      }

      const data = await fileResponse.json();

      if (!data || typeof data !== "object") {
        throw new Error("Файл не содержит корректные данные JSON");
      }

      if (!data.events) {
        throw new Error('Файл не содержит поле "events"');
      }

      if (!Array.isArray(data.events)) {
        throw new Error('Поле "events" должно быть массивом');
      }

      // Заменяем все события
      await eventsStore.replaceAllEvents(data.events);
      return true;
    } catch (error) {
      console.error("Ошибка импорта с Яндекс Диска:", error);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new Error(`Не удалось импортировать данные: ${errorMessage}`);
    } finally {
      isLoading.value = false;
    }
  };

  // Выход
  const logout = () => {
    accessToken.value = null;
    isAuthorized.value = false;
    if (import.meta.client) {
      localStorage.removeItem("yandex_disk_token");
    }
  };

  return {
    isAuthorized: computed(() => isAuthorized.value),
    isLoading: computed(() => isLoading.value),
    init,
    authorize,
    setToken,
    exportToDisk,
    importFromDisk,
    logout,
  };
};
