<script setup lang="ts">
import { ref, watch } from "vue";
import { format } from "date-fns";
import type { CalendarEvent, RecurrenceRule } from "~/shared/types/calendar";
import { useEvents } from "~/composables/useEvents";
import { useNotifications } from "~/composables/useNotifications";
import { useModal } from "~/composables/useModal";

const props = defineProps<{
  event?: CalendarEvent | null;
  date?: Date | null;
}>();

const emit = defineEmits<{
  close: [];
  save: [];
}>();

const { addEvent, updateEvent, deleteEvent } = useEvents();
const { error: showError } = useNotifications();
const { confirm } = useModal();

const colors = [
  { name: "Синий", value: "#3b82f6" },
  { name: "Зеленый", value: "#10b981" },
  { name: "Красный", value: "#ef4444" },
  { name: "Желтый", value: "#f59e0b" },
  { name: "Фиолетовый", value: "#8b5cf6" },
  { name: "Розовый", value: "#ec4899" },
  { name: "Голубой", value: "#06b6d4" },
  { name: "Оранжевый", value: "#f97316" },
];

const hasRecurrence = ref(false);

const formData = ref<{
  title: string;
  date: string;
  time?: string;
  description?: string;
  color: string;
  recurrence?: RecurrenceRule;
}>({
  title: "",
  date: props.date
    ? format(props.date, "yyyy-MM-dd")
    : format(new Date(), "yyyy-MM-dd"),
  time: "",
  description: "",
  color: colors[0].value,
  recurrence: {
    type: "monthly",
    interval: 1,
  },
});

// Следим за hasRecurrence и инициализируем recurrence если нужно
watch(hasRecurrence, (value) => {
  if (value && !formData.value.recurrence) {
    formData.value.recurrence = {
      type: "monthly",
      interval: 1,
    };
  }
});

// Заполнение формы при редактировании
watch(
  () => props.event,
  (event) => {
    if (event) {
      try {
        // Безопасное извлечение даты
        let dateStr = event.date;
        if (dateStr && typeof dateStr === "string") {
          // Если дата в формате ISO с временем, берем только дату
          if (dateStr.includes("T")) {
            dateStr = dateStr.split("T")[0];
          }
          // Проверяем, что дата в правильном формате
          if (!dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
            // Пытаемся распарсить дату
            const parsedDate = new Date(event.date);
            if (!isNaN(parsedDate.getTime())) {
              dateStr = format(parsedDate, "yyyy-MM-dd");
            } else {
              dateStr = format(new Date(), "yyyy-MM-dd");
            }
          }
        } else {
          dateStr = format(new Date(), "yyyy-MM-dd");
        }

        formData.value = {
          title: event.title || "",
          date: dateStr,
          time: event.time || "",
          description: event.description || "",
          color: event.color || colors[0].value,
          recurrence: event.recurrence
            ? {
                type: event.recurrence.type || "monthly",
                interval: event.recurrence.interval || 1,
                endDate: event.recurrence.endDate,
                count: event.recurrence.count,
              }
            : {
                type: "monthly",
                interval: 1,
              },
        };
        hasRecurrence.value = !!event.recurrence;
      } catch {
        // Используем значения по умолчанию при ошибке
        formData.value = {
          title: event.title || "",
          date: props.date
            ? format(props.date, "yyyy-MM-dd")
            : format(new Date(), "yyyy-MM-dd"),
          time: event.time || "",
          description: event.description || "",
          color: event.color || colors[0].value,
          recurrence: event.recurrence ? { ...event.recurrence } : undefined,
        };
        hasRecurrence.value = !!event.recurrence;
      }
    } else {
      // Сбрасываем форму при отсутствии события
      formData.value = {
        title: "",
        date: props.date
          ? format(props.date, "yyyy-MM-dd")
          : format(new Date(), "yyyy-MM-dd"),
        time: "",
        description: "",
        color: colors[0].value,
        recurrence: {
          type: "monthly",
          interval: 1,
        },
      };
      hasRecurrence.value = false;
    }
  },
  { immediate: true },
);

const handleSubmit = async () => {
  try {
    const eventData = {
      title: formData.value.title.trim(),
      date: formData.value.date,
      time: formData.value.time?.trim() || undefined,
      description: formData.value.description?.trim() || undefined,
      color: formData.value.color,
      recurrence:
        hasRecurrence.value && formData.value.recurrence
          ? formData.value.recurrence
          : undefined,
    };

    if (props.event) {
      await updateEvent(props.event.id, eventData);
    } else {
      await addEvent(eventData);
    }

    emit("save");
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    showError("Ошибка при сохранении события: " + errorMessage);
  }
};

const handleDelete = async () => {
  if (props.event) {
    const confirmed = await confirm({
      message: "Вы уверены, что хотите удалить это событие?",
      type: "danger",
      title: "Удаление события",
    });

    if (confirmed) {
      await deleteEvent(props.event.id);
      emit("save");
    }
  }
};

const handleClose = () => {
  emit("close");
};
</script>

<template>
  <div
    class="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
    @click.self="handleClose"
  >
    <div class="bg-gray-900 rounded-lg w-full max-w-md p-6 space-y-4">
      <h2 class="text-xl font-bold">
        {{ event ? "Редактировать событие" : "Новое событие" }}
      </h2>

      <form class="space-y-4" @submit.prevent="handleSubmit">
        <!-- Название -->
        <div>
          <label class="block text-sm font-medium mb-1">Название</label>
          <input
            v-model="formData.title"
            type="text"
            required
            class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Введите название события"
          />
        </div>

        <!-- Дата -->
        <div>
          <label class="block text-sm font-medium mb-1">Дата</label>
          <input
            v-model="formData.date"
            type="date"
            required
            class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <!-- Время -->
        <div>
          <label class="block text-sm font-medium mb-1"
            >Время (необязательно)</label
          >
          <input
            v-model="formData.time"
            type="time"
            class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <!-- Описание -->
        <div>
          <label class="block text-sm font-medium mb-1">Описание</label>
          <textarea
            v-model="formData.description"
            rows="3"
            class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            placeholder="Добавьте описание события"
          />
        </div>

        <!-- Цвет -->
        <div>
          <label class="block text-sm font-medium mb-2">Цвет</label>
          <div class="flex gap-2 flex-wrap">
            <button
              v-for="color in colors"
              :key="color.value"
              type="button"
              :class="[
                'w-10 h-10 rounded-full border-2 transition-all',
                formData.color === color.value
                  ? 'border-white scale-110'
                  : 'border-gray-600',
              ]"
              :style="{ backgroundColor: color.value }"
              @click="formData.color = color.value"
            />
          </div>
        </div>

        <!-- Повторение -->
        <div>
          <label class="flex items-center gap-2">
            <input
              v-model="hasRecurrence"
              type="checkbox"
              class="w-4 h-4 text-blue-600 bg-gray-800 border-gray-700 rounded focus:ring-blue-500"
            />
            <span class="text-sm font-medium">Повторяющееся событие</span>
          </label>

          <div
            v-if="hasRecurrence && formData.recurrence"
            class="mt-2 space-y-2 pl-6"
          >
            <div>
              <label class="block text-sm font-medium mb-1"
                >Тип повторения</label
              >
              <select
                v-model="formData.recurrence.type"
                class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="monthly">Каждый месяц</option>
                <option value="yearly">Каждый год</option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium mb-1">Интервал</label>
              <input
                v-model.number="formData.recurrence.interval"
                type="number"
                min="1"
                class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        <!-- Кнопки -->
        <div class="flex gap-3 pt-4">
          <button
            type="button"
            class="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
            @click="handleClose"
          >
            Отмена
          </button>
          <button
            type="submit"
            class="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            {{ event ? "Сохранить" : "Создать" }}
          </button>
          <button
            v-if="event"
            type="button"
            class="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
            @click="handleDelete"
          >
            Удалить
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
