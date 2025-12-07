import { ref, computed } from 'vue'
import type { CalendarEvent, RecurrenceRule } from '~/shared/types/calendar'
import { useStorage } from './useStorage'
import { getRecurringEventsForDate } from '~/utils/recurrence'
import { isSameDate } from '~/utils/dateUtils'

// Глобальное состояние (синглтон) - создается один раз и переиспользуется
const globalEvents = ref<CalendarEvent[]>([])
const globalIsLoading = ref(false)

export const useEvents = () => {
  const { loadEvents, saveEvents } = useStorage()

  // Загрузка событий из хранилища
  const load = async () => {
    globalIsLoading.value = true
    try {
      globalEvents.value = await loadEvents()
    } finally {
      globalIsLoading.value = false
    }
  }

  // Сохранение событий в хранилище
  const save = async () => {
    try {
      // Проверяем, что есть события для сохранения
      if (!Array.isArray(globalEvents.value)) {
        throw new Error('События не являются массивом')
      }
      
      const success = await saveEvents(globalEvents.value)
      if (!success) {
        const errorMsg = `Не удалось сохранить события в хранилище. Количество событий: ${globalEvents.value.length}`
        throw new Error(errorMsg)
      }
    } catch (error) {
      // Если это уже наша ошибка, просто пробрасываем
      if (error instanceof Error && error.message.includes('Не удалось сохранить события')) {
        throw error
      }
      // Иначе оборачиваем
      const errorMsg = error instanceof Error ? error.message : String(error)
      throw new Error(`Не удалось сохранить события в хранилище: ${errorMsg}`)
    }
  }

  // Получение событий для конкретной даты
  const getEventsForDate = (date: Date): CalendarEvent[] => {
    const dateStr = date.toISOString().split('T')[0]
    
    // Обычные события
    const regularEvents = globalEvents.value.filter(event => {
      const eventDate = new Date(event.date)
      return isSameDate(eventDate, date)
    })

    // Повторяющиеся события
    const recurringEvents = getRecurringEventsForDate(globalEvents.value, date)

    // Объединяем и убираем дубликаты
    const allEvents = [...regularEvents, ...recurringEvents]
    const uniqueEvents = allEvents.filter((event, index, self) =>
      index === self.findIndex(e => e.id === event.id)
    )

    return uniqueEvents
  }

  // Добавление события
  const addEvent = async (eventData: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newEvent: CalendarEvent = {
      ...eventData,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    globalEvents.value.push(newEvent)
    await save()
    return newEvent
  }

  // Добавление события БЕЗ сохранения (для батч-импорта)
  const addEventWithoutSave = (eventData: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>): CalendarEvent => {
    const newEvent: CalendarEvent = {
      ...eventData,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    globalEvents.value.push(newEvent)
    return newEvent
  }

  // Обновление события
  const updateEvent = async (id: string, updates: Partial<CalendarEvent>) => {
    const index = globalEvents.value.findIndex(e => e.id === id)
    if (index === -1) return null

    globalEvents.value[index] = {
      ...globalEvents.value[index],
      ...updates,
      updatedAt: new Date().toISOString()
    }

    await save()
    return globalEvents.value[index]
  }

  // Удаление события
  const deleteEvent = async (id: string) => {
    const index = globalEvents.value.findIndex(e => e.id === id)
    if (index === -1) return false

    globalEvents.value.splice(index, 1)
    await save()
    return true
  }

  // Получение события по ID
  const getEventById = (id: string): CalendarEvent | undefined => {
    return globalEvents.value.find(e => e.id === id)
  }

  // Замена всех событий (для импорта)
  const replaceAllEvents = async (newEvents: CalendarEvent[]) => {
    globalEvents.value = newEvents
    await save()
  }

  return {
    events: computed(() => globalEvents.value),
    isLoading: computed(() => globalIsLoading.value),
    load,
    save,
    getEventsForDate,
    addEvent,
    addEventWithoutSave,
    updateEvent,
    deleteEvent,
    getEventById,
    replaceAllEvents
  }
}

