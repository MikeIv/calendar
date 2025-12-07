<template>
  <div
    class="px-2 py-1 rounded text-xs cursor-pointer transition-colors border-l-2"
    :style="{
      borderLeftColor: eventColor,
      backgroundColor: `${eventColor}20`
    }"
    @click="handleClick"
  >
    <div class="font-medium truncate" :style="{ color: eventColor }">
      {{ event.title || 'Без названия' }}
    </div>
    <div v-if="event.time && !compact" class="text-gray-400 text-xs mt-0.5">
      {{ event.time }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { CalendarEvent } from '~/shared/types/calendar'

const props = defineProps<{
  event: CalendarEvent
  compact?: boolean
}>()

// Вычисляемое свойство для цвета с проверкой
const eventColor = computed(() => {
  // Проверяем, что цвет существует и является валидным hex цветом
  if (props.event.color && /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(props.event.color)) {
    return props.event.color
  }
  // Возвращаем цвет по умолчанию
  return '#3b82f6'
})

const emit = defineEmits<{
  click: [event: CalendarEvent]
}>()

const handleClick = (e: MouseEvent) => {
  e.stopPropagation()
  emit('click', props.event)
}
</script>

