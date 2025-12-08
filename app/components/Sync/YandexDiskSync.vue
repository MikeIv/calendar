<script setup lang="ts">
import { onMounted, computed } from "vue";
import { useYandexDisk } from "~/composables/useYandexDisk";
import { useNotifications } from "~/composables/useNotifications";

const { isAuthorized, isLoading, init, authorize, exportToDisk, logout } =
  useYandexDisk();
const { success, error } = useNotifications();

// Проверка наличия конфигурации
const isConfigured = computed(() => {
  if (import.meta.client) {
    const config = useRuntimeConfig();
    const clientId = config.public.yandexClientId;
    return !!clientId && clientId.length > 0;
  }
  return false;
});

onMounted(() => {
  init();
});

const handleAuthorize = async () => {
  if (!isConfigured.value) {
    return;
  }
  try {
    const authUrl = await authorize();
    if (import.meta.client) {
      window.location.href = authUrl;
    }
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    error("Ошибка авторизации: " + errorMessage);
  }
};

const handleExport = async () => {
  try {
    const result = await exportToDisk();
    if (result) {
      success("Данные успешно экспортированы на Яндекс Диск");
    }
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    error(`Ошибка экспорта: ${errorMessage}`);
  }
};

const handleImport = async () => {
  error(
    'Импорт из Яндекс календаря доступен через компонент "Импорт из Яндекс Календаря" в настройках',
  );
};

const handleLogout = () => {
  logout();
};
</script>

<template>
  <div class="bg-gray-900 rounded-lg p-4">
    <h2 class="text-lg font-semibold mb-4">Синхронизация с Яндекс Диском</h2>

    <div v-if="!isAuthorized" class="space-y-4">
      <div
        v-if="!isConfigured"
        class="bg-yellow-900/30 border border-yellow-700 rounded-lg p-3 text-sm"
      >
        <div class="flex gap-2">
          <svg
            class="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fill-rule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clip-rule="evenodd"
            />
          </svg>
          <div>
            <div class="font-medium text-yellow-400 mb-1">
              Требуется настройка
            </div>
            <div class="text-gray-300">
              Создайте файл
              <code class="bg-gray-800 px-1.5 py-0.5 rounded text-xs"
                >.env</code
              >
              и добавьте:
            </div>
            <code
              class="block bg-gray-800 px-2 py-1.5 rounded text-xs mt-2 text-gray-300"
            >
              NUXT_PUBLIC_YANDEX_CLIENT_ID=ваш-client-id
            </code>
            <a
              href="https://oauth.yandex.ru/"
              target="_blank"
              class="text-blue-400 hover:underline text-xs mt-2 inline-block"
            >
              Получить Client ID →
            </a>
          </div>
        </div>
      </div>
      <p v-else class="text-sm text-gray-400">
        Авторизуйтесь для синхронизации данных с Яндекс Диском
      </p>
      <button
        class="w-full px-4 py-2 bg-yellow-600 hover:bg-yellow-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="isLoading || !isConfigured"
        @click="handleAuthorize"
      >
        Авторизоваться
      </button>
    </div>

    <div v-else class="space-y-4">
      <div class="flex items-center gap-2 text-sm text-green-400">
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path
            fill-rule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
            clip-rule="evenodd"
          />
        </svg>
        Авторизован
      </div>

      <div class="flex gap-2">
        <button
          class="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          :disabled="isLoading"
          @click="handleExport"
        >
          {{ isLoading ? "Экспорт..." : "Экспорт" }}
        </button>
        <button
          class="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
          :disabled="isLoading"
          @click="handleImport"
        >
          Импорт
        </button>
        <button
          class="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
          @click="handleLogout"
        >
          Выход
        </button>
      </div>
    </div>
  </div>
</template>
