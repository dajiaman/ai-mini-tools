import { defineStore } from 'pinia'
import { useStorage } from '@vueuse/core'

export const useSettingsStore = defineStore('settings', () => {
  const apiKey = useStorage('ai-tools-api-key', '')
  const apiEndpoint = useStorage('ai-tools-api-endpoint', 'https://api.ablai.top')

  return {
    apiKey,
    apiEndpoint
  }
})
