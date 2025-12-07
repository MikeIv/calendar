import { ref } from 'vue'
import type { CalendarEvent } from '~/shared/types/calendar'
import { useEvents } from './useEvents'

export const useICalFile = () => {
  const { addEventWithoutSave, events, save, load } = useEvents()
  const isLoading = ref(false)

  // Парсинг iCal строки
  const parseICalString = (icalString: string): any[] => {
    const events: any[] = []
    const lines = icalString.split(/\r\n|\n|\r/)
    
    let currentEvent: any = null
    let isInEvent = false
    
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i].trim()
      
      // Обработка многострочных значений
      while (i + 1 < lines.length && (lines[i + 1].startsWith(' ') || lines[i + 1].startsWith('\t'))) {
        i++
        line += lines[i].trim()
      }
      
      if (line === 'BEGIN:VEVENT') {
        isInEvent = true
        currentEvent = {}
      } else if (line === 'END:VEVENT' && isInEvent) {
        isInEvent = false
        if (currentEvent) {
          events.push(currentEvent)
          currentEvent = null
        }
      } else if (isInEvent && currentEvent) {
        const colonIndex = line.indexOf(':')
        if (colonIndex > 0) {
          const key = line.substring(0, colonIndex)
          const value = line.substring(colonIndex + 1)
          
          // Парсинг ключа и параметров
          const [mainKey] = key.split(';')
          
          if (mainKey === 'DTSTART' || mainKey === 'DTEND') {
            currentEvent[mainKey] = value
          } else if (mainKey === 'SUMMARY') {
            currentEvent.SUMMARY = value
          } else if (mainKey === 'DESCRIPTION') {
            // Декодируем escaped символы
            currentEvent.DESCRIPTION = value
              .replace(/\\n/g, '\n')
              .replace(/\\,/g, ',')
              .replace(/\\;/g, ';')
              .replace(/\\\\/g, '\\')
          } else if (mainKey === 'RRULE') {
            currentEvent.RRULE = value
          } else if (mainKey === 'LOCATION') {
            currentEvent.LOCATION = value
          } else if (mainKey === 'UID') {
            currentEvent.UID = value
          }
        }
      }
    }
    
    return events
  }

  // Преобразование iCal события в формат приложения
  const convertICalEventToAppEvent = (icalEvent: any): Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'> => {
    // Парсинг даты
    const parseICalDate = (dateStr: string): Date => {
      if (!dateStr || typeof dateStr !== 'string') {
        return new Date()
      }
      
      try {
        dateStr = dateStr.trim()
        
        if (dateStr.length < 8) {
          return new Date()
        }
        
        const year = parseInt(dateStr.substring(0, 4), 10)
        const month = parseInt(dateStr.substring(4, 6), 10) - 1
        const day = parseInt(dateStr.substring(6, 8), 10)
        
        if (isNaN(year) || isNaN(month) || isNaN(day) || year < 1900 || year > 2100 || month < 0 || month > 11 || day < 1 || day > 31) {
          return new Date()
        }
        
        if (dateStr.length > 8 && dateStr.includes('T')) {
          const timePart = dateStr.substring(9)
          const hour = timePart.length >= 2 ? parseInt(timePart.substring(0, 2), 10) : 0
          const minute = timePart.length >= 4 ? parseInt(timePart.substring(2, 4), 10) : 0
          const second = timePart.length >= 6 ? parseInt(timePart.substring(4, 6), 10) : 0
          
          if (isNaN(hour) || isNaN(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
            return new Date(year, month, day)
          }
          
          return new Date(year, month, day, hour, minute, second)
        }
        
        return new Date(year, month, day)
      } catch (error) {
        return new Date()
      }
    }

    try {
      if (!icalEvent.DTSTART) {
        throw new Error('Событие без даты начала')
      }

      const startDate = parseICalDate(icalEvent.DTSTART)
      const isAllDay = icalEvent.DTSTART && icalEvent.DTSTART.length === 8

      if (isNaN(startDate.getTime())) {
        throw new Error('Некорректная дата начала')
      }

      const dateStr = startDate.toISOString().split('T')[0]
      
      let timeStr: string | undefined = undefined
      if (!isAllDay) {
        const hours = startDate.getHours().toString().padStart(2, '0')
        const minutes = startDate.getMinutes().toString().padStart(2, '0')
        timeStr = `${hours}:${minutes}`
      }

      const event: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'> = {
        title: (icalEvent.SUMMARY || 'Без названия').trim(),
        date: dateStr,
        time: timeStr,
        description: (icalEvent.DESCRIPTION || (icalEvent.LOCATION ? `📍 ${icalEvent.LOCATION}` : '')).trim(),
        color: '#3b82f6'
      }

      // Обработка повторяющихся событий (RRULE)
      if (icalEvent.RRULE) {
        const rrule = icalEvent.RRULE
        
        if (rrule.includes('FREQ=YEARLY')) {
          event.recurrence = {
            type: 'yearly',
            interval: 1
          }
        } else if (rrule.includes('FREQ=MONTHLY')) {
          event.recurrence = {
            type: 'monthly',
            interval: 1
          }
        }
      }
      
      return event
    } catch (error) {
      throw error
    }
  }

  // Импорт из .ics файла
  const importFromICalFile = async (
    file: File,
    onProgress?: (message: string, percent: number) => void
  ): Promise<number> => {
    if (!import.meta.client) {
      throw new Error('Импорт возможен только на клиенте')
    }

    isLoading.value = true
    let importedCount = 0
    const errors: Array<{ event: string, error: string }> = []

    try {
      onProgress?.('Загрузка существующих событий...', 10)
      await load()
      
      onProgress?.('Чтение файла...', 20)

      let icalStrings: string[] = []

      if (file.name.endsWith('.zip')) {
        const JSZip = (await import('jszip')).default
        const zip = new JSZip()
        const zipContent = await zip.loadAsync(file)
        
        onProgress?.('Распаковка архива...', 40)
        
        const icsFiles: string[] = []
        zipContent.forEach((relativePath, zipEntry) => {
          if (relativePath.endsWith('.ics') && !zipEntry.dir) {
            icsFiles.push(relativePath)
          }
        })

        onProgress?.(`Найдено ${icsFiles.length} календарей...`, 50)

        for (const icsPath of icsFiles) {
          const content = await zipContent.file(icsPath)?.async('string')
          if (content) {
            icalStrings.push(content)
          }
        }
      } else if (file.name.endsWith('.ics') || file.name.endsWith('.ical')) {
        const content = await file.text()
        icalStrings.push(content)
      } else {
        throw new Error('Неподдерживаемый формат файла. Используйте .zip, .ics или .ical')
      }

      onProgress?.(`Обработка ${icalStrings.length} календарей...`, 60)

      let totalEvents = 0
      for (let i = 0; i < icalStrings.length; i++) {
        const icalString = icalStrings[i]
        const icalEvents = parseICalString(icalString)
        totalEvents += icalEvents.length

        onProgress?.(`Импорт событий (${i + 1}/${icalStrings.length})...`, 60 + (i / icalStrings.length) * 30)

        for (let j = 0; j < icalEvents.length; j++) {
          const icalEvent = icalEvents[j]
          try {
            const event = convertICalEventToAppEvent(icalEvent)
            addEventWithoutSave(event)
            importedCount++
          } catch (error) {
            const eventTitle = icalEvent.SUMMARY || 'Без названия'
            const errorMsg = error instanceof Error ? error.message : String(error)
            errors.push({ event: eventTitle, error: errorMsg })
          }
        }
      }

      onProgress?.('Сохранение событий...', 95)
      await save()

      return importedCount
    } catch (error) {
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // Экспорт событий в .ics файл
  const exportToICalFile = (): void => {
    if (!import.meta.client) {
      throw new Error('Экспорт возможен только на клиенте')
    }

    const formatICalDate = (date: Date, time?: string): string => {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      
      if (time) {
        const [hours, minutes] = time.split(':')
        return `${year}${month}${day}T${hours}${minutes}00`
      }
      
      return `${year}${month}${day}`
    }

    const escapeICalText = (text: string): string => {
      return text
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\n/g, '\\n')
    }

    let icalContent = 'BEGIN:VCALENDAR\r\n'
    icalContent += 'VERSION:2.0\r\n'
    icalContent += 'PRODID:-//Calendar App//EN\r\n'
    icalContent += 'CALSCALE:GREGORIAN\r\n'
    icalContent += 'METHOD:PUBLISH\r\n'

    events.value.forEach((event) => {
      const eventDate = new Date(event.date)
      
      icalContent += 'BEGIN:VEVENT\r\n'
      icalContent += `UID:${event.id}\r\n`
      icalContent += `DTSTART:${formatICalDate(eventDate, event.time)}\r\n`
      
      if (event.time) {
        icalContent += `DTEND:${formatICalDate(eventDate, event.time)}\r\n`
      }
      
      icalContent += `SUMMARY:${escapeICalText(event.title)}\r\n`
      
      if (event.description) {
        icalContent += `DESCRIPTION:${escapeICalText(event.description)}\r\n`
      }
      
      if (event.recurrence) {
        let rrule = ''
        if (event.recurrence.type === 'yearly') {
          rrule = 'FREQ=YEARLY'
        } else if (event.recurrence.type === 'monthly') {
          rrule = 'FREQ=MONTHLY'
        }
        
        if (event.recurrence.interval && event.recurrence.interval > 1) {
          rrule += `;INTERVAL=${event.recurrence.interval}`
        }
        
        if (event.recurrence.endDate) {
          const endDate = new Date(event.recurrence.endDate)
          const year = endDate.getFullYear()
          const month = String(endDate.getMonth() + 1).padStart(2, '0')
          const day = String(endDate.getDate()).padStart(2, '0')
          rrule += `;UNTIL=${year}${month}${day}`
        }
        
        if (rrule) {
          icalContent += `RRULE:${rrule}\r\n`
        }
      }
      
      icalContent += `DTSTAMP:${formatICalDate(new Date(), '00:00')}\r\n`
      icalContent += 'END:VEVENT\r\n'
    })

    icalContent += 'END:VCALENDAR\r\n'

    // Создаем и скачиваем файл
    const blob = new Blob([icalContent], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `calendar-export-${new Date().toISOString().split('T')[0]}.ics`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return {
    isLoading,
    importFromICalFile,
    exportToICalFile
  }
}

