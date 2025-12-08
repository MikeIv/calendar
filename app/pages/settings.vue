<script setup lang="ts">
import { onMounted } from 'vue'
import { useEvents } from '~/composables/useEvents'
import { useNotifications } from '~/composables/useNotifications'

const { events, isLoading, load } = useEvents()
const { success, error, warning, info } = useNotifications()

onMounted(async () => {
  await load()
})

const handleRefresh = async () => {
  await load()
  info('Данные обновлены')
}

const testSuccess = () => {
  success('Операция выполнена успешно! Все данные сохранены.')
}

const testError = () => {
  error('Произошла ошибка при выполнении операции. Пожалуйста, попробуйте снова.')
}

const testWarning = () => {
  warning('Внимание! Это действие может привести к потере данных.')
}

const testInfo = () => {
  info('Полезная информация: система работает в штатном режиме.')
}

const testLongMessage = () => {
  error('Это очень длинное сообщение об ошибке, которое демонстрирует, как уведомление обрабатывает многострочный текст и длинные строки. Оно должно корректно отображаться с переносами строк и не выходить за границы контейнера.')
}

const testMultiple = () => {
  success('Первое уведомление: успех!')
  setTimeout(() => error('Второе уведомление: ошибка!'), 300)
  setTimeout(() => warning('Третье уведомление: предупреждение!'), 600)
  setTimeout(() => info('Четвертое уведомление: информация!'), 900)
}
</script>

<template>
  <div :class="$style.page">
    <div :class="$style.header">
      <div :class="$style.headerContent">
        <NuxtLink
          to="/"
          :class="$style.backButton"
          aria-label="Назад"
        >
          <svg :class="$style.backIcon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
        </NuxtLink>
        <h1 :class="$style.title">Настройки</h1>
      </div>
    </div>
    
    <div :class="$style.content">
      <!-- Тестирование уведомлений -->
      <div :class="$style.section">
        <h2 :class="$style.sectionTitle">Тестирование уведомлений</h2>
        <p :class="$style.sectionDescription">
          Нажмите на кнопки ниже, чтобы увидеть различные типы всплывающих уведомлений
        </p>
        <div :class="$style.buttonGrid">
          <button
            :class="[$style.button, $style.buttonSuccess]"
            @click="testSuccess"
          >
            <svg :class="$style.buttonIcon" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
            </svg>
            Успех
          </button>
          <button
            :class="[$style.button, $style.buttonError]"
            @click="testError"
          >
            <svg :class="$style.buttonIcon" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
            </svg>
            Ошибка
          </button>
          <button
            :class="[$style.button, $style.buttonWarning]"
            @click="testWarning"
          >
            <svg :class="$style.buttonIcon" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
            </svg>
            Предупреждение
          </button>
          <button
            :class="[$style.button, $style.buttonInfo]"
            @click="testInfo"
          >
            <svg :class="$style.buttonIcon" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" />
            </svg>
            Информация
          </button>
        </div>
        <div :class="$style.buttonRow">
          <button
            :class="[$style.button, $style.buttonFull, $style.buttonPurple]"
            @click="testLongMessage"
          >
            Длинное сообщение
          </button>
        </div>
        <div :class="$style.buttonRow">
          <button
            :class="[$style.button, $style.buttonFull, $style.buttonIndigo]"
            @click="testMultiple"
          >
            Показать все типы сразу
          </button>
        </div>
      </div>
      
      <!-- Диагностика -->
      <div :class="$style.section">
        <h2 :class="$style.sectionTitle">Диагностика</h2>
        <div :class="$style.diagnosticList">
          <div :class="$style.diagnosticItem">
            <span :class="$style.diagnosticLabel">Всего событий:</span>
            <span :class="$style.diagnosticValue">{{ events.length }}</span>
          </div>
          <div :class="$style.diagnosticItem">
            <span :class="$style.diagnosticLabel">Загружено:</span>
            <span :class="[isLoading ? $style.diagnosticLoading : $style.diagnosticLoaded]">
              {{ isLoading ? 'Загрузка...' : 'Да' }}
            </span>
          </div>
        </div>
        <div :class="$style.buttonRow">
          <button
            :class="[$style.button, $style.buttonFull, $style.buttonInfo]"
            @click="handleRefresh"
          >
            Обновить данные
          </button>
        </div>
      </div>
      
      <!-- Импорт и экспорт .ics файлов -->
      <ICSFileImportExport />
      
      <!-- Российские праздники -->
      <RussianHolidays />
    </div>
  </div>
</template>

<style module lang="scss">
.page {
  min-height: 100vh;
  background-color: var(--a-bg-primary);
}

.header {
  position: sticky;
  top: 0;
  z-index: 20;
  background-color: var(--a-bg-secondary);
  border-bottom: 1px solid var(--a-border-light);
}

.headerContent {
  display: flex;
  align-items: center;
  gap: rem(16);
  padding: rem(16);
}

.backButton {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: rem(8);
  border-radius: var(--a-borderR--x6);
  transition: background-color 0.2s ease;
  color: var(--a-text-primary);

  &:hover {
    background-color: var(--a-bg-accent);
  }
}

.backIcon {
  width: rem(24);
  height: rem(24);
}

.title {
  font-size: rem(20);
  font-weight: 700;
  color: var(--a-text-primary);
}

.content {
  padding: rem(16);
  display: flex;
  flex-direction: column;
  gap: rem(24);
}

.section {
  background-color: var(--a-bg-secondary);
  border-radius: var(--a-borderR--x10);
  padding: rem(16);
}

.sectionTitle {
  font-size: rem(18);
  font-weight: 600;
  margin-bottom: rem(16);
  color: var(--a-text-primary);
}

.sectionDescription {
  font-size: rem(14);
  color: var(--a-text-secondary);
  margin-bottom: rem(16);
}

.buttonGrid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: rem(12);
}

.buttonRow {
  margin-top: rem(12);
}

.button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: rem(8);
  padding: rem(12) rem(16);
  border-radius: var(--a-borderR--x10);
  font-size: rem(14);
  font-weight: 500;
  transition: background-color 0.2s ease;
  border: none;
  cursor: pointer;
  color: var(--a-white);
}

.buttonFull {
  width: 100%;
}

.buttonIcon {
  width: rem(20);
  height: rem(20);
}

.buttonSuccess {
  background-color: var(--a-success);

  &:hover {
    background-color: var(--a-success-hover);
  }
}

.buttonError {
  background-color: var(--a-error);

  &:hover {
    background-color: var(--a-error-hover);
  }
}

.buttonWarning {
  background-color: var(--a-warning);

  &:hover {
    background-color: var(--a-warning-hover);
  }
}

.buttonInfo {
  background-color: var(--a-info);

  &:hover {
    background-color: var(--a-info-hover);
  }
}

.buttonPurple {
  background-color: var(--a-purple);

  &:hover {
    background-color: var(--a-purple-hover);
  }
}

.buttonIndigo {
  background-color: var(--a-indigo);

  &:hover {
    background-color: var(--a-indigo-hover);
  }
}

.diagnosticList {
  display: flex;
  flex-direction: column;
  gap: rem(8);
  font-size: rem(14);
  margin-bottom: rem(16);
}

.diagnosticItem {
  display: flex;
  justify-content: space-between;
}

.diagnosticLabel {
  color: var(--a-text-secondary);
}

.diagnosticValue {
  font-weight: 500;
  color: var(--a-text-primary);
}

.diagnosticLoading {
  color: var(--a-warning);
}

.diagnosticLoaded {
  color: var(--a-success);
}
</style>
