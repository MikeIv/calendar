<script setup lang="ts">
import { computed, h, type Component } from 'vue'
import { useNotifications, type NotificationType, type Notification } from '~/composables/useNotifications'

export interface NotificationToastProps {
  /** Позиция контейнера уведомлений */
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center'
  /** Максимальная ширина уведомления */
  maxWidth?: string
  /** Минимальная ширина уведомления */
  minWidth?: string
  /** Z-index контейнера */
  zIndex?: number
}

const props = withDefaults(defineProps<NotificationToastProps>(), {
  position: 'top-right',
  maxWidth: '500px',
  minWidth: '300px',
  zIndex: 50
})

const { notifications, remove } = useNotifications()

// Оптимизация: кеширование иконок
const iconCache = new Map<NotificationType, Component>()

const getIcon = (type: NotificationType): Component => {
  if (iconCache.has(type)) {
    return iconCache.get(type)!
  }

  const icons: Record<NotificationType, Component> = {
    success: () => h('svg', {
      fill: 'currentColor',
      viewBox: '0 0 20 20',
      'aria-hidden': 'true',
      focusable: 'false'
    }, [
      h('path', {
        'fill-rule': 'evenodd',
        d: 'M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z',
        'clip-rule': 'evenodd'
      })
    ]),
    error: () => h('svg', {
      fill: 'currentColor',
      viewBox: '0 0 20 20',
      'aria-hidden': 'true',
      focusable: 'false'
    }, [
      h('path', {
        'fill-rule': 'evenodd',
        d: 'M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z',
        'clip-rule': 'evenodd'
      })
    ]),
    warning: () => h('svg', {
      fill: 'currentColor',
      viewBox: '0 0 20 20',
      'aria-hidden': 'true',
      focusable: 'false'
    }, [
      h('path', {
        'fill-rule': 'evenodd',
        d: 'M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z',
        'clip-rule': 'evenodd'
      })
    ]),
    info: () => h('svg', {
      fill: 'currentColor',
      viewBox: '0 0 20 20',
      'aria-hidden': 'true',
      focusable: 'false'
    }, [
      h('path', {
        'fill-rule': 'evenodd',
        d: 'M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z',
        'clip-rule': 'evenodd'
      })
    ])
  }

  const icon = icons[type]
  iconCache.set(type, icon)
  return icon
}

const getNotificationClasses = (notification: Notification): string => {
  const baseClasses = 'border'
  const typeClasses = {
    success: 'bg-green-900/90 border-green-700 text-green-100',
    error: 'bg-red-900/90 border-red-700 text-red-100',
    warning: 'bg-yellow-900/90 border-yellow-700 text-yellow-100',
    info: 'bg-blue-900/90 border-blue-700 text-blue-100'
  }
  const customClass = notification.customClass ? ` ${notification.customClass}` : ''
  return `${baseClasses} ${typeClasses[notification.type]}${customClass}`
}

const getIconClasses = (type: NotificationType): string => {
  const typeClasses = {
    success: 'text-green-400',
    error: 'text-red-400',
    warning: 'text-yellow-400',
    info: 'text-blue-400'
  }
  return typeClasses[type]
}

const getPositionClasses = computed(() => {
  const positions = {
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'top-center': 'top-4 left-1/2 -translate-x-1/2',
    'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2'
  }
  return positions[props.position]
})

const getAriaLive = (type: NotificationType): 'polite' | 'assertive' => {
  return type === 'error' ? 'assertive' : 'polite'
}

const handleNotificationClick = (notification: Notification) => {
  if (!notification.persistent) {
    remove(notification.id)
  }
}

const handleActionClick = async (notification: Notification, actionIndex: number) => {
  const action = notification.actions?.[actionIndex]
  if (action) {
    await action.action()
    // Автоматически закрываем уведомление после действия (можно настроить)
    remove(notification.id)
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      :class="['fixed', getPositionClasses, 'space-y-2 pointer-events-none']"
      :style="{ zIndex: props.zIndex }"
      role="region"
      aria-label="Уведомления"
      aria-live="polite"
      aria-atomic="false"
    >
      <TransitionGroup name="notification" tag="div">
        <article
          v-for="notification in notifications"
          :key="notification.id"
          :class="getNotificationClasses(notification)"
          :style="{
            minWidth: props.minWidth,
            maxWidth: props.maxWidth
          }"
          class="pointer-events-auto rounded-lg p-4 shadow-lg border backdrop-blur-sm animate-slide-in"
          role="alert"
          :aria-live="getAriaLive(notification.type)"
          :aria-atomic="true"
          @click="handleNotificationClick(notification)"
        >
          <div class="flex items-start gap-3">
            <!-- Иконка типа уведомления -->
            <div :class="getIconClasses(notification.type)" class="flex-shrink-0 mt-0.5" aria-hidden="true">
              <component :is="getIcon(notification.type)" class="w-5 h-5" />
            </div>

            <!-- Контент уведомления -->
            <div class="flex-1 min-w-0">
              <!-- Заголовок (если есть) -->
              <h3 v-if="notification.title" class="text-sm font-semibold mb-1 break-words">
                {{ notification.title }}
              </h3>

              <!-- Сообщение -->
              <div class="text-sm font-medium break-words whitespace-pre-line">
                <p v-if="!notification.html">{{ notification.message }}</p>
                <div v-else v-html="notification.message" />
              </div>

              <!-- Действия (если есть) -->
              <div v-if="notification.actions && notification.actions.length > 0" class="flex gap-2 mt-3">
                <button
                  v-for="(action, index) in notification.actions"
                  :key="index"
                  :class="[
                    'px-3 py-1.5 text-xs font-medium rounded transition-colors',
                    action.variant === 'primary'
                      ? 'bg-white/20 hover:bg-white/30 text-white'
                      : 'bg-white/10 hover:bg-white/20 text-white/90'
                  ]"
                  @click.stop="handleActionClick(notification, index)"
                >
                  {{ action.label }}
                </button>
              </div>
            </div>

            <!-- Кнопка закрытия -->
            <button
              class="flex-shrink-0 text-gray-400 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-white/50 rounded"
              aria-label="Закрыть уведомление"
              @click.stop="remove(notification.id)"
            >
              <svg
                class="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </article>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.notification-enter-active,
.notification-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.notification-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.notification-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

.notification-move {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Анимация появления в зависимости от позиции */
[class*="top-right"] .notification-enter-from,
[class*="top-right"] .notification-leave-to {
  transform: translateX(100%);
}

[class*="top-left"] .notification-enter-from,
[class*="top-left"] .notification-leave-to {
  transform: translateX(-100%);
}

[class*="bottom-right"] .notification-enter-from,
[class*="bottom-right"] .notification-leave-to {
  transform: translateX(100%);
}

[class*="bottom-left"] .notification-enter-from,
[class*="bottom-left"] .notification-leave-to {
  transform: translateX(-100%);
}

[class*="top-center"] .notification-enter-from,
[class*="top-center"] .notification-leave-to,
[class*="bottom-center"] .notification-enter-from,
[class*="bottom-center"] .notification-leave-to {
  transform: translateY(-100%) translateX(-50%);
}

@keyframes slide-in {
  from {
    opacity: 0;
    transform: translateX(100%);
  }

  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.animate-slide-in {
  animation: slide-in 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Улучшенная доступность для фокуса */
button:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
</style>

