import localforage from 'localforage'

export default defineNuxtPlugin(() => {
  // Инициализация localforage уже происходит в composable useStorage
  // Этот плагин можно использовать для глобальной настройки
  localforage.config({
    name: 'MobileCalendar',
    storeName: 'events',
    description: 'Хранилище событий календаря'
  })
})

