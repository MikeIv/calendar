import { ref, computed } from 'vue'
import { getMonthDays, getNextMonth, getPreviousMonth, getWeekdayNames } from '~/utils/dateUtils'
import { useEvents } from './useEvents'
import { getHolidaysForDate } from '~/utils/holidays'
import type { CalendarDay } from '~/shared/types/calendar'

export const useCalendar = (firstDayOfWeek: number = 1) => {
  const currentDate = ref(new Date())
  const { getEventsForDate } = useEvents()

  const monthDays = computed(() => {
    const days = getMonthDays(currentDate.value, firstDayOfWeek)
    
    return days.map(date => {
      const events = getEventsForDate(date)
      const holidays = getHolidaysForDate(date)
      
      return {
        date,
        isCurrentMonth: date.getMonth() === currentDate.value.getMonth(),
        isToday: date.toDateString() === new Date().toDateString(),
        events,
        holidays
      } as CalendarDay
    })
  })

  const currentMonthName = computed(() => {
    return currentDate.value.toLocaleDateString('ru-RU', { 
      month: 'long', 
      year: 'numeric' 
    })
  })

  const weekdayNames = computed(() => getWeekdayNames(firstDayOfWeek))

  const goToNextMonth = () => {
    currentDate.value = getNextMonth(currentDate.value)
  }

  const goToPreviousMonth = () => {
    currentDate.value = getPreviousMonth(currentDate.value)
  }

  const goToToday = () => {
    currentDate.value = new Date()
  }

  const goToDate = (date: Date) => {
    currentDate.value = new Date(date)
  }

  return {
    currentDate: computed(() => currentDate.value),
    monthDays,
    currentMonthName,
    weekdayNames,
    goToNextMonth,
    goToPreviousMonth,
    goToToday,
    goToDate
  }
}

