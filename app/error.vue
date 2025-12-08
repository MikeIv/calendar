<script setup lang="ts">
const props = defineProps<{
  error: {
    statusCode: number
    statusMessage?: string
  }
}>()

const handleError = () => {
  clearError({ redirect: '/' })
}
</script>

<template>
  <div class="min-h-screen bg-black text-white flex items-center justify-center p-4">
    <div class="text-center">
      <h1 class="text-4xl font-bold mb-4">{{ error.statusCode }}</h1>
      <p class="text-xl mb-6">{{ error.statusMessage || 'Произошла ошибка' }}</p>
      <button
        class="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg transition-colors"
        @click="handleError"
      >
        Вернуться на главную
      </button>
    </div>
  </div>
</template>


