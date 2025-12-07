<template>
  <div class="bg-gray-900 rounded-lg p-4">
    <h2 class="text-lg font-semibold mb-4">Импорт и экспорт календаря (.ics)</h2>
    
    <div class="space-y-4">
      <!-- Информация -->
      <div class="bg-blue-900/30 border border-blue-700 rounded-lg p-3 text-sm">
        <div class="flex gap-2">
          <svg class="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" />
          </svg>
          <div>
            <div class="font-medium text-blue-400 mb-1">Формат .ics</div>
            <div class="text-gray-300">
              <p>Поддерживается импорт и экспорт календарей в стандартном формате iCalendar (.ics).</p>
              <p class="mt-1">Можно импортировать ZIP-архивы с несколькими календарями или отдельные .ics файлы.</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Импорт -->
      <div>
        <h3 class="text-md font-medium mb-2">Импорт</h3>
        <label class="block text-sm font-medium mb-2">Выберите файл календаря:</label>
        <input
          ref="fileInput"
          type="file"
          accept=".zip,.ics,.ical"
          @change="handleFileSelect"
          class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm
                 file:mr-4 file:py-2 file:px-4
                 file:rounded-lg file:border-0
                 file:text-sm file:font-semibold
                 file:bg-blue-600 file:text-white
                 hover:file:bg-blue-700
                 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <!-- Статус импорта -->
      <div v-if="selectedFile" class="text-sm text-gray-400">
        <div class="flex items-center gap-2">
          <svg class="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
          </svg>
          Файл выбран: {{ selectedFile.name }}
        </div>
      </div>

      <!-- Прогресс импорта -->
      <div v-if="importProgress" class="space-y-2">
        <div class="text-sm text-gray-400">{{ importProgress }}</div>
        <div class="w-full bg-gray-700 rounded-full h-2">
          <div 
            class="bg-blue-600 h-2 rounded-full transition-all duration-300" 
            :style="{ width: progressPercent + '%' }"
          ></div>
        </div>
      </div>

      <!-- Результат импорта -->
      <div v-if="importResult" class="bg-green-900/30 border border-green-700 rounded-lg p-3 text-sm">
        <div class="flex gap-2 text-green-400">
          <svg class="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
          </svg>
          <div>{{ importResult }}</div>
        </div>
      </div>

      <!-- Ошибка импорта -->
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
        class="w-full px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="isLoading || !selectedFile"
      >
        {{ isLoading ? 'Импорт...' : 'Импортировать события' }}
      </button>

      <!-- Разделитель -->
      <div class="border-t border-gray-700 my-4"></div>

      <!-- Экспорт -->
      <div>
        <h3 class="text-md font-medium mb-2">Экспорт</h3>
        <p class="text-sm text-gray-400 mb-3">
          Экспортировать все события календаря в файл .ics
        </p>
        <button
          @click="handleExport"
          class="w-full px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
        >
          📥 Экспортировать календарь
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useICalFile } from '~/composables/useICalFile'
import { useEvents } from '~/composables/useEvents'
import { useNotifications } from '~/composables/useNotifications'

const { isLoading, importFromICalFile, exportToICalFile } = useICalFile()
const { events, load } = useEvents()
const { success, error: showError } = useNotifications()

const fileInput = ref<HTMLInputElement | null>(null)
const selectedFile = ref<File | null>(null)
const importProgress = ref('')
const progressPercent = ref(0)
const importResult = ref('')
const errorMessage = ref('')

const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target.files && target.files[0]) {
    selectedFile.value = target.files[0]
    importResult.value = ''
    errorMessage.value = ''
    importProgress.value = ''
    progressPercent.value = 0
  }
}

const handleImport = async () => {
  if (!selectedFile.value) return

  try {
    errorMessage.value = ''
    importResult.value = ''
    importProgress.value = 'Обработка файла...'
    progressPercent.value = 10

    const count = await importFromICalFile(
      selectedFile.value,
      (progress: string, percent: number) => {
        importProgress.value = progress
        progressPercent.value = percent
      }
    )

    progressPercent.value = 100
    importResult.value = `✓ Успешно импортировано ${count} событий`
    importProgress.value = ''
    
    await load()
    success(`Импортировано ${count} событий`)
    
    // Сброс формы через 3 секунды
    setTimeout(() => {
      selectedFile.value = null
      if (fileInput.value) {
        fileInput.value.value = ''
      }
      importResult.value = ''
      importProgress.value = ''
      progressPercent.value = 0
    }, 3000)

  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    errorMessage.value = 'Ошибка: ' + errorMsg
    importProgress.value = ''
    progressPercent.value = 0
    showError(errorMsg)
  }
}

const handleExport = () => {
  try {
    if (events.value.length === 0) {
      showError('Нет событий для экспорта')
      return
    }

    exportToICalFile()
    success(`Экспортировано ${events.value.length} событий`)
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    showError('Ошибка экспорта: ' + errorMsg)
  }
}
</script>

