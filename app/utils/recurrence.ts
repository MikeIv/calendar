import { addMonths, addYears, startOfDay } from 'date-fns'
import type { CalendarEvent, RecurrenceRule } from '~/shared/types/calendar'

export function generateRecurringDates(
  event: CalendarEvent,
  startDate: Date,
  endDate: Date
): Date[] {
  if (!event.recurrence) {
    return []
  }

  const dates: Date[] = []
  const eventDate = new Date(event.date)
  const rule = event.recurrence

  let currentDate = new Date(eventDate)

  // Проверяем ограничения
  const hasEndDate = rule.endDate && new Date(rule.endDate) < endDate
  const endLimit = hasEndDate ? new Date(rule.endDate) : endDate
  const maxCount = rule.count || Infinity

  let count = 0

  while (currentDate <= endLimit && count < maxCount) {
    if (currentDate >= startDate && currentDate <= endDate) {
      dates.push(new Date(currentDate))
    }

    // Переходим к следующей дате
    if (rule.type === 'monthly') {
      currentDate = addMonths(currentDate, rule.interval)
    } else if (rule.type === 'yearly') {
      currentDate = addYears(currentDate, rule.interval)
    }

    count++
  }

  return dates
}

export function getRecurringEventsForDate(
  events: CalendarEvent[],
  date: Date
): CalendarEvent[] {
  const result: CalendarEvent[] = []
  const targetDate = startOfDay(date)

  for (const event of events) {
    if (!event.recurrence) continue

    const eventDate = startOfDay(new Date(event.date))
    
    // Проверяем, попадает ли дата в повторения
    const recurringDates = generateRecurringDates(
      event,
      targetDate,
      targetDate
    )

    if (recurringDates.some(d => isSameDay(d, targetDate))) {
      result.push({
        ...event,
        date: targetDate.toISOString()
      })
    }
  }

  return result
}

function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  )
}

