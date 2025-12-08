# Документация системы уведомлений

## Обзор

Универсальная система уведомлений с поддержкой семантичных HTML тегов, доступности (a11y) и расширенных возможностей.

## Основное использование

### Базовое использование (обратная совместимость)

```typescript
import { useNotifications } from '~/composables/useNotifications'

const { success, error, warning, info } = useNotifications()

// Простые уведомления
success('Операция выполнена успешно!')
error('Произошла ошибка')
warning('Внимание!')
info('Полезная информация')

// С кастомной длительностью
success('Сообщение', 3000) // исчезнет через 3 секунды
error('Ошибка', 0) // не исчезнет автоматически
```

## Расширенные возможности

### Уведомления с заголовком

```typescript
const { success } = useNotifications()

success('Данные успешно сохранены', {
  title: 'Сохранение завершено',
  duration: 5000
})
```

### Уведомления с действиями

```typescript
const { error } = useNotifications()

error('Не удалось загрузить данные', {
  title: 'Ошибка загрузки',
  actions: [
    {
      label: 'Повторить',
      variant: 'primary',
      action: async () => {
        await retryLoad()
      }
    },
    {
      label: 'Отмена',
      variant: 'secondary',
      action: () => {
        console.log('Отменено')
      }
    }
  ],
  duration: 0 // не закрывать автоматически при наличии действий
})
```

### Постоянные уведомления

```typescript
const { warning } = useNotifications()

warning('Важное предупреждение', {
  persistent: true, // не закрывается при клике
  duration: 0 // не исчезает автоматически
})
```

### Кастомные стили

```typescript
const { info } = useNotifications()

info('Кастомное уведомление', {
  customClass: 'my-custom-class',
  duration: 5000
})
```

### HTML контент (используйте с осторожностью)

```typescript
const { info } = useNotifications()

info('<strong>Важно:</strong> Проверьте настройки', {
  html: true,
  duration: 5000
})
```

## Настройка компонента

### Позиция уведомлений

```vue
<template>
  <!-- По умолчанию: top-right -->
  <NotificationToast />
  
  <!-- Другие позиции -->
  <NotificationToast position="top-left" />
  <NotificationToast position="bottom-right" />
  <NotificationToast position="bottom-left" />
  <NotificationToast position="top-center" />
  <NotificationToast position="bottom-center" />
</template>
```

### Кастомные размеры и z-index

```vue
<template>
  <NotificationToast 
    position="top-right"
    :min-width="'250px'"
    :max-width="'600px'"
    :z-index="100"
  />
</template>
```

## API Reference

### `useNotifications()`

Возвращает объект с методами:

- `notifications` - реактивный список уведомлений
- `show(message, type, options)` - показать уведомление
- `success(message, options)` - показать уведомление об успехе
- `error(message, options)` - показать уведомление об ошибке
- `warning(message, options)` - показать предупреждение
- `info(message, options)` - показать информационное уведомление
- `remove(id)` - удалить уведомление по ID
- `clear()` - очистить все уведомления

### `NotificationOptions`

```typescript
interface NotificationOptions {
  type?: 'success' | 'error' | 'warning' | 'info'
  duration?: number // в миллисекундах, 0 = не удалять автоматически
  title?: string // заголовок уведомления
  actions?: NotificationAction[] // массив действий
  html?: boolean // разрешить HTML в сообщении
  persistent?: boolean // не закрывать при клике
  customClass?: string // кастомный CSS класс
}
```

### `NotificationAction`

```typescript
interface NotificationAction {
  label: string // текст кнопки
  action: () => void | Promise<void> // функция-обработчик
  variant?: 'primary' | 'secondary' // стиль кнопки
}
```

## Особенности

### ✅ Оптимизации

- Кеширование иконок для лучшей производительности
- Правильная очистка таймеров при удалении уведомлений
- Ограничение максимального количества уведомлений (по умолчанию 5)

### ✅ Доступность (a11y)

- Семантичные HTML теги (`<article>`, `role="alert"`)
- ARIA атрибуты (`aria-live`, `aria-atomic`, `aria-label`)
- Правильная навигация с клавиатуры
- Фокус-индикаторы для интерактивных элементов

### ✅ Универсальность

- Полная типизация TypeScript
- Настраиваемая позиция отображения
- Поддержка кастомных стилей
- Расширяемая архитектура

## Примеры использования в реальных сценариях

### Обработка ошибок API

```typescript
try {
  await saveData()
  success('Данные сохранены')
} catch (error) {
  error('Не удалось сохранить данные', {
    title: 'Ошибка сохранения',
    actions: [
      {
        label: 'Повторить',
        variant: 'primary',
        action: async () => {
          await saveData()
        }
      }
    ],
    duration: 0
  })
}
```

### Уведомление о синхронизации

```typescript
const syncData = async () => {
  info('Синхронизация данных...', { duration: 0 })
  
  try {
    await sync()
    remove(syncNotificationId)
    success('Данные синхронизированы')
  } catch {
    remove(syncNotificationId)
    error('Ошибка синхронизации')
  }
}
```

### Подтверждение действий

```typescript
const deleteItem = () => {
  warning('Вы уверены, что хотите удалить этот элемент?', {
    title: 'Подтверждение удаления',
    actions: [
      {
        label: 'Удалить',
        variant: 'primary',
        action: async () => {
          await performDelete()
          success('Элемент удален')
        }
      },
      {
        label: 'Отмена',
        variant: 'secondary',
        action: () => {}
      }
    ],
    duration: 0
  })
}
```

