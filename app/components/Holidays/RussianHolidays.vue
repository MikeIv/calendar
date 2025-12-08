<script setup lang="ts">
import { ref, onMounted } from 'vue'

const showHolidays = ref(true)

const toggleHolidays = () => {
  const config = useAppConfig()
  config.calendar.showHolidays = showHolidays.value
}

onMounted(() => {
  const config = useAppConfig()
  showHolidays.value = config.calendar.showHolidays ?? true
})
</script>

<template>
  <div class="bg-gray-900 rounded-lg p-4">
    <div class="flex items-center justify-between mb-4">
      <h2 class="text-lg font-semibold">Российские праздники</h2>
      <label class="flex items-center gap-2 cursor-pointer">
        <input
          v-model="showHolidays"
          type="checkbox"
          class="w-4 h-4 text-blue-600 bg-gray-800 border-gray-700 rounded focus:ring-blue-500"
          @change="toggleHolidays"
        />
        <span class="text-sm">Показывать праздники</span>
      </label>
    </div>
    <p class="text-sm text-gray-400">
      Официальные и культурные праздники России автоматически отображаются в календаре
    </p>
  </div>
</template>


