<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useYandexDisk } from '~/composables/useYandexDisk'

const { setToken } = useYandexDisk()
const processing = ref(true)
const error = ref<string | null>(null)

onMounted(() => {
  if (import.meta.client) {
    // Извлекаем токен из URL фрагмента
    const hash = window.location.hash.substring(1)
    const params = new URLSearchParams(hash)
    const accessToken = params.get('access_token')
    const errorParam = params.get('error')

    if (errorParam) {
      error.value = `Ошибка авторизации: ${errorParam}`
      processing.value = false
    } else if (accessToken) {
      setToken(accessToken)
      processing.value = false
    } else {
      error.value = 'Токен не найден'
      processing.value = false
    }
  }
})
</script>

<template>
  <div class="min-h-screen bg-oled-black text-white flex items-center justify-center p-4">
    <div class="text-center">
      <div v-if="processing" class="space-y-4">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
        <p>Обработка авторизации...</p>
      </div>
      <div v-else-if="error" class="space-y-4">
        <p class="text-red-400">{{ error }}</p>
        <NuxtLink to="/settings" class="text-blue-400 hover:underline">
          Вернуться в настройки
        </NuxtLink>
      </div>
      <div v-else class="space-y-4">
        <p class="text-green-400">Авторизация успешна!</p>
        <NuxtLink to="/settings" class="text-blue-400 hover:underline">
          Вернуться в настройки
        </NuxtLink>
      </div>
    </div>
  </div>
</template>


