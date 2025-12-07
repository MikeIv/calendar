import { ref } from 'vue'

export interface ConfirmOptions {
  title?: string
  message: string
  confirmText?: string
  cancelText?: string
  type?: 'danger' | 'warning' | 'info'
}

export interface PromptOptions {
  title?: string
  message: string
  placeholder?: string
  defaultValue?: string
  confirmText?: string
  cancelText?: string
  required?: boolean
}

const confirmState = ref<{
  visible: boolean
  options: ConfirmOptions | null
  resolve: ((value: boolean) => void) | null
}>({
  visible: false,
  options: null,
  resolve: null
})

const promptState = ref<{
  visible: boolean
  options: PromptOptions | null
  resolve: ((value: string | null) => void) | null
  inputValue: string
}>({
  visible: false,
  options: null,
  resolve: null,
  inputValue: ''
})

export const useModal = () => {
  const confirm = (options: ConfirmOptions | string): Promise<boolean> => {
    return new Promise((resolve) => {
      const opts: ConfirmOptions = typeof options === 'string' 
        ? { message: options }
        : options

      confirmState.value = {
        visible: true,
        options: {
          title: opts.title || 'Подтверждение',
          message: opts.message,
          confirmText: opts.confirmText || 'Да',
          cancelText: opts.cancelText || 'Отмена',
          type: opts.type || 'info'
        },
        resolve
      }
    })
  }

  const prompt = (options: PromptOptions | string): Promise<string | null> => {
    return new Promise((resolve) => {
      const opts: PromptOptions = typeof options === 'string'
        ? { message: options }
        : options

      promptState.value = {
        visible: true,
        options: {
          title: opts.title || 'Ввод данных',
          message: opts.message,
          placeholder: opts.placeholder || '',
          defaultValue: opts.defaultValue || '',
          confirmText: opts.confirmText || 'ОК',
          cancelText: opts.cancelText || 'Отмена',
          required: opts.required !== false
        },
        resolve,
        inputValue: opts.defaultValue || ''
      }
    })
  }

  const handleConfirm = (result: boolean) => {
    if (confirmState.value.resolve) {
      confirmState.value.resolve(result)
    }
    confirmState.value = {
      visible: false,
      options: null,
      resolve: null
    }
  }

  const handlePrompt = (result: string | null) => {
    if (promptState.value.resolve) {
      promptState.value.resolve(result)
    }
    promptState.value = {
      visible: false,
      options: null,
      resolve: null,
      inputValue: ''
    }
  }

  const updatePromptValue = (value: string) => {
    promptState.value.inputValue = value
  }

  return {
    confirmState,
    promptState,
    confirm,
    prompt,
    handleConfirm,
    handlePrompt,
    updatePromptValue
  }
}

