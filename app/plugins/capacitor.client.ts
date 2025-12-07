import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import { App } from '@capacitor/app'

export default defineNuxtPlugin(async () => {
  if (Capacitor.isNativePlatform()) {
    // Настройка статус-бара для Android
    try {
      await StatusBar.setStyle({ style: Style.Dark })
      await StatusBar.setBackgroundColor({ color: '#000000' })
    } catch (error) {
      // Игнорируем ошибки настройки статус-бара
    }

    // Обработка событий приложения
    App.addListener('appStateChange', () => {
      // Обработка изменения состояния приложения
    })
  }
})

