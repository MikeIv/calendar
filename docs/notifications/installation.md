# 📦 Инструкция по установке системы уведомлений

Пошаговое руководство по установке и настройке системы уведомлений в различных типах проектов.

## 📋 Содержание

1. [Для Nuxt 3](#для-nuxt-3)
2. [Для Vue 3 (Vite)](#для-vue-3-vite)
3. [Для Vue 3 (Webpack)](#для-vue-3-webpack)
4. [Проверка установки](#проверка-установки)
5. [Настройка Tailwind CSS](#настройка-tailwind-css)

---

## 🚀 Для Nuxt 3

### Шаг 1: Структура проекта

Создайте следующую структуру папок (если их нет):

```
ваш-проект/
├── app/
│   ├── composables/
│   │   └── useNotifications.ts
│   └── components/
│       └── NotificationToast.vue
└── nuxt.config.ts
```

### Шаг 2: Копирование файлов

Скопируйте файлы:

1. **`app/composables/useNotifications.ts`** - composable для управления уведомлениями
2. **`app/components/NotificationToast.vue`** - компонент отображения

### Шаг 3: Подключение компонента

Откройте `app/app.vue` (или создайте, если его нет):

```vue
<script setup lang="ts">
import { useNotifications } from '~/composables/useNotifications'

const { notifications, remove } = useNotifications()
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  
  <!-- Компонент уведомлений -->
  <NotificationToast :notifications="notifications" :on-remove="remove" />
</template>
```

Или в `app/layouts/default.vue`:

```vue
<script setup lang="ts">
import { useNotifications } from '~/composables/useNotifications'

const { notifications, remove } = useNotifications()
</script>

<template>
  <div>
    <slot />
  </div>
  
  <!-- Компонент уведомлений -->
  <NotificationToast :notifications="notifications" :on-remove="remove" />
</template>
```

### Шаг 4: Проверка

Создайте тестовую страницу:

```vue
<!-- app/pages/test.vue -->
<script setup lang="ts">
import { useNotifications } from '~/composables/useNotifications'

const { success, error, warning, info } = useNotifications()
</script>

<template>
  <div class="p-8">
    <h1 class="text-2xl mb-4">Тест уведомлений</h1>
    <div class="flex gap-4">
      <button @click="success('Успех!')" class="px-4 py-2 bg-green-500 text-white rounded">
        Успех
      </button>
      <button @click="error('Ошибка!')" class="px-4 py-2 bg-red-500 text-white rounded">
        Ошибка
      </button>
      <button @click="warning('Предупреждение!')" class="px-4 py-2 bg-yellow-500 text-white rounded">
        Предупреждение
      </button>
      <button @click="info('Информация!')" class="px-4 py-2 bg-blue-500 text-white rounded">
        Информация
      </button>
    </div>
  </div>
</template>
```

Запустите проект:

```bash
npm run dev
```

Откройте `/test` и нажмите кнопки - уведомления должны появиться в правом верхнем углу.

---

## ⚡ Для Vue 3 (Vite)

### Шаг 1: Структура проекта

```
ваш-проект/
├── src/
│   ├── composables/
│   │   └── useNotifications.ts
│   ├── components/
│   │   └── NotificationToast.vue
│   └── App.vue
└── package.json
```

### Шаг 2: Копирование файлов

Скопируйте файлы в соответствующие папки.

**Важно:** В `useNotifications.ts` измените импорт, если используете алиасы:

```typescript
// Если используете алиасы (например, @/composables)
import { ref, computed } from "vue";

// Остальной код без изменений
```

В `NotificationToast.vue` измените импорт:

```typescript
// Было (для Nuxt):
import { useNotifications, type NotificationType, type Notification } from '~/composables/useNotifications'

// Стало (выберите один вариант):
// Вариант 1: Если используете алиасы (@)
import { useNotifications, type NotificationType, type Notification } from '@/composables/useNotifications'

// Вариант 2: Относительный путь
import { useNotifications, type NotificationType, type Notification } from '../composables/useNotifications'
```

**Примечание:** В `NotificationToast.vue` не нужно импортировать `useNotifications` - компонент получает уведомления через пропсы.

### Шаг 3: Настройка алиасов (опционально)

В `vite.config.ts`:

```typescript
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  }
})
```

В `tsconfig.json`:

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### Шаг 4: Подключение компонента

В `src/App.vue`:

```vue
<script setup lang="ts">
import { useNotifications } from '@/composables/useNotifications'
import NotificationToast from './components/NotificationToast.vue'

const { notifications, remove } = useNotifications()
</script>

<template>
  <div id="app">
    <!-- Ваш контент -->
    <router-view />
    
    <!-- Компонент уведомлений -->
    <NotificationToast :notifications="notifications" :on-remove="remove" />
  </div>
</template>
```

### Шаг 5: Использование

В любом компоненте:

```vue
<script setup lang="ts">
import { useNotifications } from '@/composables/useNotifications'

const { success } = useNotifications()

const handleClick = () => {
  success('Успешно!')
}
</script>
```

---

## 📦 Для Vue 3 (Webpack)

### Шаг 1: Структура проекта

Аналогично Vue 3 (Vite), но структура может отличаться в зависимости от шаблона.

### Шаг 2: Настройка алиасов

В `vue.config.js`:

```javascript
const path = require('path')

module.exports = {
  configureWebpack: {
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src')
      }
    }
  }
}
```

### Шаг 3: Остальные шаги

Следуйте инструкциям для Vue 3 (Vite), начиная с шага 2.

---

## ✅ Проверка установки

### Тест 1: Базовое использование

```vue
<script setup lang="ts">
import { useNotifications } from '~/composables/useNotifications' // или @/composables/useNotifications

const { success, error, warning, info } = useNotifications()

const testNotifications = () => {
  success('Тест успеха')
  setTimeout(() => error('Тест ошибки'), 500)
  setTimeout(() => warning('Тест предупреждения'), 1000)
  setTimeout(() => info('Тест информации'), 1500)
}
</script>

<template>
  <button @click="testNotifications">Тест уведомлений</button>
</template>
```

### Тест 2: Расширенные возможности

```vue
<script setup lang="ts">
import { useNotifications } from '~/composables/useNotifications'

const { success } = useNotifications()

const testAdvanced = () => {
  success('Уведомление с заголовком', {
    title: 'Заголовок',
    actions: [
      {
        label: 'Действие',
        variant: 'primary',
        action: () => {
          console.log('Действие выполнено')
        }
      }
    ],
    duration: 0
  })
}
</script>

<template>
  <button @click="testAdvanced">Тест расширенных возможностей</button>
</template>
```

---

## 🎨 Настройка Tailwind CSS

### Для Nuxt 3

Tailwind CSS обычно уже настроен. Если нет:

```bash
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init
```

В `nuxt.config.ts`:

```typescript
export default defineNuxtConfig({
  css: ['~/assets/css/main.css'],
  // ...
})
```

### Для Vue 3

Установите Tailwind CSS:

```bash
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

В `tailwind.config.js`:

```javascript
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

В `src/main.css` (или `src/assets/css/main.css`):

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

Импортируйте в `main.ts`:

```typescript
import { createApp } from 'vue'
import App from './App.vue'
import './main.css' // или './assets/css/main.css'

createApp(App).mount('#app')
```

**Примечание:** Компонент также работает без Tailwind CSS, используя CSS переменные для стилизации.

---

## 🔧 Решение проблем

### Проблема: "Cannot find module '~/composables/useNotifications'"

**Решение для Nuxt 3:**
- Убедитесь, что файл находится в `app/composables/`
- Перезапустите dev сервер

**Решение для Vue 3:**
- Используйте относительный путь: `'../composables/useNotifications'`
- Или настройте алиасы и используйте: `'@/composables/useNotifications'`

### Проблема: Стили не применяются

**Решение:**
1. Убедитесь, что Tailwind CSS установлен и настроен (опционально)
2. Проверьте, что CSS переменные определены (если используете кастомизацию)
3. Перезапустите dev сервер

### Проблема: Компонент не отображается

**Решение:**
1. Убедитесь, что `<NotificationToast />` добавлен в корневой компонент
2. Проверьте, что переданы обязательные пропсы `notifications` и `on-remove`
3. Проверьте консоль браузера на ошибки
4. Убедитесь, что `z-index` достаточен (по умолчанию 50)

### Проблема: TypeScript ошибки

**Решение:**
1. Убедитесь, что TypeScript правильно настроен
2. Проверьте `tsconfig.json` на наличие правильных путей
3. Перезапустите TypeScript сервер в IDE

### Проблема: "Property 'notifications' does not exist"

**Решение:**
- Убедитесь, что вы используете composable правильно:
  ```typescript
  const { notifications, remove } = useNotifications()
  ```
- Проверьте, что передаете `notifications` и `on-remove` в компонент:
  ```vue
  <NotificationToast :notifications="notifications" :on-remove="remove" />
  ```

---

## 📝 Чек-лист установки

- [ ] Файлы скопированы в правильные папки
- [ ] Компонент `<NotificationToast />` добавлен в корневой компонент
- [ ] Переданы обязательные пропсы `notifications` и `on-remove`
- [ ] Tailwind CSS установлен и настроен (опционально)
- [ ] Импорты исправлены (если не используете Nuxt)
- [ ] Тестовые уведомления работают
- [ ] Нет ошибок в консоли

---

## 🎯 Следующие шаги

После успешной установки:

1. Прочитайте [полную документацию](./README.md)
2. Изучите [примеры использования](./usage.md)
3. Настройте позицию и стили под ваш проект
4. Интегрируйте в ваши компоненты

---

**Готово!** 🎉 Система уведомлений установлена и готова к использованию.

