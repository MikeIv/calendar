<template>
  <div class="min-h-screen bg-oled-black">
    <div class="sticky top-0 z-20 bg-gray-900 border-b border-gray-800">
      <div class="flex items-center gap-4 p-4">
        <NuxtLink
          to="/"
          class="p-2 hover:bg-gray-800 rounded-lg transition-colors"
          aria-label="Назад"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
        </NuxtLink>
        <h1 class="text-xl font-bold">Настройки</h1>
      </div>
    </div>
    
    <div class="p-4 space-y-6">
      <!-- Тестирование уведомлений -->
      <div class="bg-gray-900 rounded-lg p-4">
        <h2 class="text-lg font-semibold mb-4">Тестирование уведомлений</h2>
        <p class="text-sm text-gray-400 mb-4">
          Нажмите на кнопки ниже, чтобы увидеть различные типы всплывающих уведомлений
        </p>
        <div class="grid grid-cols-2 gap-3">
          <button
            @click="testSuccess"
            class="px-4 py-3 bg-green-600 hover:bg-green-700 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2"
          >
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
            </svg>
            Успех
          </button>
          <button
            @click="testError"
            class="px-4 py-3 bg-red-600 hover:bg-red-700 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2"
          >
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
            </svg>
            Ошибка
          </button>
          <button
            @click="testWarning"
            class="px-4 py-3 bg-yellow-600 hover:bg-yellow-700 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2"
          >
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
            </svg>
            Предупреждение
          </button>
          <button
            @click="testInfo"
            class="px-4 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2"
          >
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" />
            </svg>
            Информация
          </button>
        </div>
        <div class="mt-3">
          <button
            @click="testLongMessage"
            class="w-full px-4 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors text-sm font-medium"
          >
            Длинное сообщение
          </button>
        </div>
        <div class="mt-3">
          <button
            @click="testMultiple"
            class="w-full px-4 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors text-sm font-medium"
          >
            Показать все типы сразу
          </button>
        </div>
      </div>
      
      <!-- Диагностика -->
      <div class="bg-gray-900 rounded-lg p-4">
        <h2 class="text-lg font-semibold mb-4">Диагностика</h2>
        <div class="space-y-2 text-sm">
          <div class="flex justify-between">
            <span class="text-gray-400">Всего событий:</span>
            <span class="font-medium">{{ events.length }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-400">Загружено:</span>
            <span :class="isLoading ? 'text-yellow-400' : 'text-green-400'">
              {{ isLoading ? 'Загрузка...' : 'Да' }}
            </span>
          </div>
        </div>
        <div class="mt-4">
          <button
            @click="handleRefresh"
            class="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-sm"
          >
            Обновить данные
          </button>
        </div>
      </div>
      
      <!-- Импорт и экспорт .ics файлов -->
      <ICSFileImportExport />
      
      <!-- Российские праздники -->
      <RussianHolidays />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useEvents } from '~/composables/useEvents'
import { useNotifications } from '~/composables/useNotifications'

const { events, isLoading, load } = useEvents()
const { success, error, warning, info } = useNotifications()

onMounted(async () => {
  await load()
})

const handleRefresh = async () => {
  await load()
  info('Данные обновлены')
}

const testSuccess = () => {
  success('Операция выполнена успешно! Все данные сохранены.')
}

const testError = () => {
  error('Произошла ошибка при выполнении операции. Пожалуйста, попробуйте снова.')
}

const testWarning = () => {
  warning('Внимание! Это действие может привести к потере данных.')
}

const testInfo = () => {
  info('Полезная информация: система работает в штатном режиме.')
}

const testLongMessage = () => {
  error('Это очень длинное сообщение об ошибке, которое демонстрирует, как уведомление обрабатывает многострочный текст и длинные строки. Оно должно корректно отображаться с переносами строк и не выходить за границы контейнера.')
}

const testMultiple = () => {
  success('Первое уведомление: успех!')
  setTimeout(() => error('Второе уведомление: ошибка!'), 300)
  setTimeout(() => warning('Третье уведомление: предупреждение!'), 600)
  setTimeout(() => info('Четвертое уведомление: информация!'), 900)
}
</script>

