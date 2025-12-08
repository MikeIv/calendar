<script setup lang="ts">
import { useModal } from "~/composables/useModal";

const { confirmState, promptState, handleConfirm, handlePrompt } = useModal();

const getConfirmButtonClasses = (type: string): string => {
  const classes = {
    danger: "bg-red-600 hover:bg-red-700",
    warning: "bg-yellow-600 hover:bg-yellow-700",
    info: "bg-blue-600 hover:bg-blue-700",
  };
  return classes[type as keyof typeof classes] || classes.info;
};

const handlePromptSubmit = () => {
  if (
    promptState.value.options?.required &&
    !promptState.value.inputValue.trim()
  ) {
    return;
  }
  handlePrompt(promptState.value.inputValue.trim() || null);
};
</script>

<template>
  <!-- Confirm Modal -->
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="confirmState.visible"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        @click.self="handleConfirm(false)"
      >
        <div
          class="bg-gray-900 rounded-lg border border-gray-700 shadow-xl max-w-md w-full"
        >
          <div class="p-6">
            <h3 class="text-lg font-semibold mb-2">
              {{ confirmState.options?.title || "Подтверждение" }}
            </h3>
            <p class="text-gray-300 mb-6 whitespace-pre-line">
              {{ confirmState.options?.message }}
            </p>
            <div class="flex gap-3 justify-end">
              <button
                class="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                @click="handleConfirm(false)"
              >
                {{ confirmState.options?.cancelText || "Отмена" }}
              </button>
              <button
                :class="
                  getConfirmButtonClasses(confirmState.options?.type || 'info')
                "
                class="px-4 py-2 rounded-lg transition-colors"
                @click="handleConfirm(true)"
              >
                {{ confirmState.options?.confirmText || "Да" }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Prompt Modal -->
    <Transition name="modal">
      <div
        v-if="promptState.visible"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        @click.self="handlePrompt(null)"
      >
        <div
          class="bg-gray-900 rounded-lg border border-gray-700 shadow-xl max-w-md w-full"
        >
          <div class="p-6">
            <h3 class="text-lg font-semibold mb-2">
              {{ promptState.options?.title || "Ввод данных" }}
            </h3>
            <p class="text-gray-300 mb-4">
              {{ promptState.options?.message }}
            </p>
            <input
              v-model="promptState.inputValue"
              type="text"
              :placeholder="promptState.options?.placeholder"
              class="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-6"
              autofocus
              @keyup.enter="handlePromptSubmit"
            />
            <div class="flex gap-3 justify-end">
              <button
                class="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                @click="handlePrompt(null)"
              >
                {{ promptState.options?.cancelText || "Отмена" }}
              </button>
              <button
                :disabled="
                  promptState.options?.required &&
                  !promptState.inputValue.trim()
                "
                class="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
                @click="handlePromptSubmit"
              >
                {{ promptState.options?.confirmText || "ОК" }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-active > div,
.modal-leave-active > div {
  transition: transform 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from > div,
.modal-leave-to > div {
  transform: scale(0.9);
}
</style>
