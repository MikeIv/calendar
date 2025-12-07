import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, addMonths, subMonths, startOfWeek, endOfWeek } from 'date-fns'
import { ru } from 'date-fns/locale'

export function getMonthDays(date: Date, firstDayOfWeek: number = 1): Date[] {
  const monthStart = startOfMonth(date)
  const monthEnd = endOfMonth(date)
  
  // Начало недели для календаря
  const calendarStart = startOfWeek(monthStart, { 
    weekStartsOn: firstDayOfWeek as 0 | 1 | 2 | 3 | 4 | 5 | 6 
  })
  
  // Конец недели для календаря
  const calendarEnd = endOfWeek(monthEnd, { 
    weekStartsOn: firstDayOfWeek as 0 | 1 | 2 | 3 | 4 | 5 | 6 
  })
  
  return eachDayOfInterval({ start: calendarStart, end: calendarEnd })
}

export function formatDate(date: Date, formatStr: string = 'dd.MM.yyyy'): string {
  return format(date, formatStr, { locale: ru })
}

export function formatTime(date: Date): string {
  return format(date, 'HH:mm')
}

export function isSameDate(date1: Date, date2: Date): boolean {
  return isSameDay(date1, date2)
}

export function isDateToday(date: Date): boolean {
  return isToday(date)
}

export function getNextMonth(date: Date): Date {
  return addMonths(date, 1)
}

export function getPreviousMonth(date: Date): Date {
  return subMonths(date, 1)
}

export function getWeekdayNames(firstDayOfWeek: number = 1): string[] {
  const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
  if (firstDayOfWeek === 0) {
    return ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
  }
  return weekdays
}

