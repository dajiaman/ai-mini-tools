import axios from 'axios'
import { useSettingsStore } from '../stores/settings'

const apiClient = axios.create({
  headers: {
    'Content-Type': 'application/json'
  }
})

apiClient.interceptors.request.use((config) => {
  const settingsStore = useSettingsStore()
  if (settingsStore.apiKey) {
    config.headers.Authorization = `Bearer ${settingsStore.apiKey}`
  }
  config.baseURL = settingsStore.apiEndpoint
  return config
})

export default {
  // Text to Image
  generateImage(prompt, model = 'nano-banana', n = 1) {
    const payload = {
      prompt,
      n,
      model
    }

    // Unify endpoint for all models
    return apiClient.post('/v1/images/generations', payload)
  },

  // Video Generation (Placeholder - adjust based on actual API)
  generateVideo(prompt, imageUrl = null) {
    return apiClient.post('/v1/video/generations', {
      prompt,
      image_url: imageUrl
    })
  },

  // Edit Image
  editImage(prompt, imageFile, maskFile = null, model = 'nano-banana', n = 1) {
    const formData = new FormData()
    formData.append('prompt', prompt)
    formData.append('image', imageFile)
    if (maskFile) {
      formData.append('mask', maskFile)
    }
    formData.append('n', n)
    formData.append('model', model)

    // Use full URL for editing as requested
    return apiClient.post('https://one.api4gpt.com/v1/images/edits', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  }
}
