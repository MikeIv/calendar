<template>
  <div class="bg-gray-900 rounded-lg p-4">
    <h2 class="text-lg font-semibold mb-4">Импорт из Яндекс Календаря</h2>
    
    <div class="space-y-4">
      <!-- Информация -->
      <div class="bg-yellow-900/30 border border-yellow-700 rounded-lg p-3 text-sm">
        <div class="flex gap-2">
          <svg class="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" />
          </svg>
          <div>
            <div class="font-medium text-yellow-400 mb-1">Импорт через CalDAV</div>
            <div class="text-gray-300 space-y-1">
              <p>1. Укажите URL вашего календаря (CalDAV)</p>
              <p>2. При необходимости введите логин и пароль</p>
              <p>3. Нажмите "Импортировать события"</p>
            </div>
          </div>
        </div>
      </div>

      <!-- URL календаря -->
      <div>
        <label class="block text-sm font-medium mb-2">URL CalDAV календаря:</label>
        <input
          v-model="caldavUrl"
          type="text"
          placeholder="https://caldav.yandex.ru/calendars/..."
          class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm
                 focus:outline-none focus:ring-2 focus:ring-yellow-500"
        />
      </div>

      <!-- Учетные данные (опционально) -->
      <div class="space-y-2">
        <div class="flex items-center gap-2">
          <input
            v-model="useAuth"
            type="checkbox"
            id="useAuth"
            class="w-4 h-4 text-yellow-600 bg-gray-700 border-gray-600 rounded focus:ring-yellow-500"
          />
          <label for="useAuth" class="text-sm text-gray-300">Использовать аутентификацию</label>
        </div>
        
        <div v-if="useAuth" class="space-y-2 pl-6">
          <div>
            <label class="block text-sm font-medium mb-1">Логин (email):</label>
            <input
              v-model="username"
              type="text"
              placeholder="your-email@yandex.ru"
              class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm
                     focus:outline-none focus:ring-2 focus:ring-yellow-500"
            />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Пароль:</label>
            <input
              v-model="password"
              type="password"
              placeholder="Ваш пароль"
              class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm
                     focus:outline-none focus:ring-2 focus:ring-yellow-500"
            />
          </div>
        </div>
      </div>

      <!-- Прогресс -->
      <div v-if="importProgress" class="space-y-2">
        <div class="text-sm text-gray-400">{{ importProgress }}</div>
        <div class="w-full bg-gray-700 rounded-full h-2">
          <div 
            class="bg-yellow-600 h-2 rounded-full transition-all duration-300" 
            :style="{ width: progressPercent + '%' }"
          ></div>
        </div>
      </div>

      <!-- Результат -->
      <div v-if="importResult" class="bg-green-900/30 border border-green-700 rounded-lg p-3 text-sm">
        <div class="flex gap-2 text-green-400">
          <svg class="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
          </svg>
          <div>{{ importResult }}</div>
        </div>
      </div>

      <!-- Ошибка -->
      <div v-if="errorMessage" class="bg-red-900/30 border border-red-700 rounded-lg p-3 text-sm">
        <div class="flex gap-2 text-red-400">
          <svg class="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
          </svg>
          <div>{{ errorMessage }}</div>
        </div>
      </div>

      <!-- Кнопка импорта -->
      <button
        @click="handleImport"
        class="w-full px-4 py-2 bg-yellow-600 hover:bg-yellow-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="isLoading || !caldavUrl || (useAuth && (!username || !password))"
      >
        {{ isLoading ? 'Импорт...' : 'Импортировать события' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useYandexCalendar } from '~/composables/useYandexCalendar'

const { isLoading, importFromCalDAV } = useYandexCalendar()

const caldavUrl = ref('')
const useAuth = ref(false)
const username = ref('')
const password = ref('')
const importProgress = ref('')
const progressPercent = ref(0)
const importResult = ref('')
const errorMessage = ref('')

const handleImport = async () => {
  if (!caldavUrl.value) {
    errorMessage.value = 'Укажите URL календаря'
    return
  }

  if (useAuth.value && (!username.value || !password.value)) {
    errorMessage.value = 'Укажите логин и пароль'
    return
  }

  try {
    errorMessage.value = ''
    importResult.value = ''
    importProgress.value = 'Подключение к календарю...'
    progressPercent.value = 10

    const count = await importFromCalDAV(
      caldavUrl.value,
      useAuth.value ? username.value : undefined,
      useAuth.value ? password.value : undefined,
      (progress: string, percent: number) => {
        importProgress.value = progress
        progressPercent.value = percent
      }
    )

    progressPercent.value = 100
    importResult.value = `✓ Успешно импортировано ${count} событий`
    importProgress.value = ''

  } catch (error) {
    errorMessage.value = 'Ошибка: ' + (error as Error).message
    importProgress.value = ''
    progressPercent.value = 0
  }
}
</script>

