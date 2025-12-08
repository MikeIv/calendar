<script setup lang="ts">
import { ref } from "vue";
import { useCalendar } from "~/composables/useCalendar";
import type { CalendarEvent } from "~/shared/types/calendar";

const {
  monthDays,
  currentMonthName,
  weekdayNames,
  goToNextMonth,
  goToPreviousMonth,
  goToToday,
} = useCalendar();

const selectedEvent = ref<CalendarEvent | null>(null);
const selectedDate = ref<Date | null>(null);
const showEventForm = ref(false);

const selectDate = (date: Date) => {
  selectedDate.value = date;
  selectedEvent.value = null;
  showEventForm.value = true;
};

const openEvent = (event: CalendarEvent) => {
  try {
    selectedEvent.value = event;

    // Безопасное создание даты
    let eventDate: Date;
    if (event.date) {
      // Если дата в формате ISO с временем или только дата
      if (typeof event.date === "string") {
        // Проверяем формат даты
        if (event.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
          // Формат YYYY-MM-DD
          const [year, month, day] = event.date.split("-").map(Number);
          eventDate = new Date(year, month - 1, day);
        } else if (event.date.includes("T")) {
          // Формат ISO с временем
          eventDate = new Date(event.date);
        } else {
          // Пытаемся распарсить как есть
          eventDate = new Date(event.date);
        }

        // Проверяем, что дата валидна
        if (isNaN(eventDate.getTime())) {
          eventDate = new Date();
        }
      } else {
        eventDate = new Date(event.date);
      }
    } else {
      eventDate = new Date();
    }

    selectedDate.value = eventDate;
    showEventForm.value = true;
  } catch {
    // В случае ошибки все равно открываем форму, но с текущей датой
    selectedDate.value = new Date();
    showEventForm.value = true;
  }
};

const closeEventForm = () => {
  showEventForm.value = false;
  selectedEvent.value = null;
  selectedDate.value = null;
};

const handleEventSave = () => {
  closeEventForm();
};
</script>

<template>
  <div class="min-h-screen bg-oled-black text-white">
    <!-- Заголовок с навигацией -->
    <div class="sticky top-0 bg-gray-900 z-10 border-b border-gray-800">
      <div class="flex items-center justify-between p-4">
        <button
          class="p-2 hover:bg-gray-800 rounded-lg transition-colors"
          aria-label="Предыдущий месяц"
          @click="goToPreviousMonth"
        >
          <svg
            class="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </button>

        <div class="flex items-center gap-4">
          <h2 class="text-xl font-semibold capitalize">
            {{ currentMonthName }}
          </h2>
          <button
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-sm"
            @click="goToToday"
          >
            Сегодня
          </button>
        </div>

        <button
          class="p-2 hover:bg-gray-800 rounded-lg transition-colors"
          aria-label="Следующий месяц"
          @click="goToNextMonth"
        >
          <svg
            class="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 5l7 7-7 7"
            />
          </svg>
        </button>
      </div>
    </div>

    <!-- Дни недели -->
    <div class="grid grid-cols-7 gap-1 p-2 bg-gray-900">
      <div
        v-for="dayName in weekdayNames"
        :key="dayName"
        class="text-center text-sm font-medium text-gray-400 py-2"
      >
        {{ dayName }}
      </div>
    </div>

    <!-- Календарная сетка -->
    <div class="grid grid-cols-7 gap-1 p-2">
      <div
        v-for="day in monthDays"
        :key="day.date.toISOString()"
        :class="[
          'min-h-24 p-1 rounded-lg border transition-colors',
          day.isCurrentMonth
            ? 'bg-gray-900 border-gray-800'
            : 'bg-gray-950 border-gray-900',
          day.isToday ? 'ring-2 ring-blue-500' : '',
          'hover:bg-gray-800 cursor-pointer',
        ]"
        @click="selectDate(day.date)"
      >
        <!-- Номер дня -->
        <div
          :class="[
            'text-sm font-medium mb-1',
            day.isCurrentMonth ? 'text-white' : 'text-gray-600',
            day.isToday ? 'text-blue-400 font-bold' : '',
          ]"
        >
          {{ day.date.getDate() }}
        </div>

        <!-- Праздники -->
        <div v-if="day.holidays.length > 0" class="space-y-1">
          <div
            v-for="holiday in day.holidays.slice(0, 2)"
            :key="holiday.id"
            class="text-xs px-1 py-0.5 rounded bg-yellow-600 text-black truncate"
            :title="holiday.name"
          >
            {{ holiday.name }}
          </div>
        </div>

        <!-- События -->
        <div class="space-y-1 mt-1">
          <EventCard
            v-for="event in day.events.slice(0, 3)"
            :key="event.id"
            :event="event"
            :compact="true"
            @click="openEvent(event)"
          />
          <div
            v-if="day.events.length > 3"
            class="text-xs text-gray-400 text-center"
          >
            +{{ day.events.length - 3 }}
          </div>
        </div>
      </div>
    </div>

    <!-- Модальное окно для добавления/редактирования события -->
    <EventForm
      v-if="selectedEvent || showEventForm"
      :event="selectedEvent"
      :date="selectedDate"
      @close="closeEventForm"
      @save="handleEventSave"
    />
  </div>
</template>
