export interface CalendarEvent {
  id: string
  title: string
  date: string // ISO date string
  time?: string // HH:mm format
  description?: string
  color: string
  recurrence?: RecurrenceRule
  createdAt: string
  updatedAt: string
}

export interface RecurrenceRule {
  type: 'monthly' | 'yearly'
  interval: number // каждые N месяцев/лет
  endDate?: string // дата окончания повторений
  count?: number // количество повторений
}

export interface Holiday {
  id: string
  name: string
  date: string // ISO date string
  type: 'official' | 'religious' | 'cultural'
}

export interface CalendarDay {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  events: CalendarEvent[]
  holidays: Holiday[]
}

