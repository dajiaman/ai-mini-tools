<script setup>
import { ref, computed } from 'vue'
import { useTaskStore } from '../stores/tasks'
import { useSettingsStore } from '../stores/settings'
import api from '../services/api'

const prompt = ref('')
const imageUrl = ref('')
const isGenerating = ref(false)
const currentResult = ref(null)
const error = ref(null)

const taskStore = useTaskStore()
const settingsStore = useSettingsStore()

const canGenerate = computed(() => prompt.value.trim().length > 0 && !isGenerating.value)

const generate = async () => {
  if (!settingsStore.apiKey) {
    error.value = '请先在设置中配置 API Key'
    return
  }

  isGenerating.value = true
  error.value = null
  currentResult.value = null

  const task = taskStore.addTask({
    type: 'video-generation',
    prompt: prompt.value,
    imageUrl: imageUrl.value
  })

  try {
    taskStore.updateTaskStatus(task.id, 'processing')
    const response = await api.generateVideo(prompt.value, imageUrl.value || null)
    
    const videoUrl = response.data.data?.[0]?.url || response.data.url
    
    if (!videoUrl) {
       if (response.status === 200 && !response.data.url) {
          throw new Error('视频生成任务已提交，但 API 未返回视频 URL')
       }
       throw new Error('API 返回的数据格式不正确')
    }

    currentResult.value = videoUrl
    taskStore.updateTaskStatus(task.id, 'completed', videoUrl)
  } catch (err) {
    console.error(err)
    const errorMessage = err.response?.data?.error?.message || err.message || '未知错误'
    error.value = `生成失败: ${errorMessage}`
    taskStore.updateTaskStatus(task.id, 'failed', null, errorMessage)
  } finally {
    isGenerating.value = false
  }
}
</script>

<template>
  <div class="flex h-full gap-6">
    <!-- Left Control Panel -->
    <div class="w-[400px] flex flex-col gap-4 shrink-0 h-full overflow-y-auto pr-2">
      
      <div class="flex items-center gap-2 text-gray-200 mb-2">
        <div class="i-carbon-video text-yellow-400 text-xl"></div>
        <h2 class="font-bold text-lg">视频生成</h2>
      </div>

      <!-- Prompt Input -->
      <div class="bg-[#2d2d2d] rounded-xl p-4 flex flex-col gap-3">
        <label class="text-sm font-medium text-gray-300">视频描述</label>
        <textarea 
          v-model="prompt"
          class="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg p-3 text-sm text-gray-200 placeholder-gray-600 focus:border-yellow-400 focus:outline-none transition-colors resize-none h-32" 
          placeholder="描述你想要生成的视频内容..."
        ></textarea>
      </div>

      <!-- Image Input -->
      <div class="bg-[#2d2d2d] rounded-xl p-4 flex flex-col gap-3">
        <label class="text-sm font-medium text-gray-300">参考图片 (可选)</label>
        <input 
          v-model="imageUrl"
          type="text"
          class="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg p-3 text-sm text-gray-200 placeholder-gray-600 focus:border-yellow-400 focus:outline-none transition-colors" 
          placeholder="输入图片 URL..."
        />
        <div v-if="imageUrl" class="mt-2 rounded-lg overflow-hidden h-32 bg-[#1a1a1a] flex items-center justify-center border border-gray-700">
          <img :src="imageUrl" class="h-full object-contain" @error="imageUrl = ''" />
        </div>
      </div>

      <!-- Settings -->
      <div class="bg-[#2d2d2d] rounded-xl p-4 flex flex-col gap-4">
         <div>
          <label class="text-sm font-medium text-gray-300 mb-2 block">视频时长</label>
          <div class="flex bg-[#1a1a1a] p-1 rounded-lg border border-gray-700">
             <button class="flex-1 py-1.5 text-xs rounded text-gray-300 hover:bg-[#3d3d3d]">2s</button>
             <button class="flex-1 py-1.5 text-xs rounded bg-yellow-400 text-black font-bold">4s</button>
             <button class="flex-1 py-1.5 text-xs rounded text-gray-300 hover:bg-[#3d3d3d]">8s</button>
          </div>
         </div>
      </div>

      <!-- Generate Button -->
      <div class="mt-auto pt-2">
        <div class="text-xs text-red-400 mb-2 text-center" v-if="error">{{ error }}</div>
        <button 
          @click="generate" 
          :disabled="!canGenerate"
          class="w-full bg-yellow-400 hover:bg-yellow-300 text-black font-bold py-3 rounded-xl transition-all shadow-lg shadow-yellow-400/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2"
        >
          <div v-if="isGenerating" class="i-carbon-circle-dash animate-spin text-lg"></div>
          <span v-else>生成视频</span>
        </button>
      </div>
    </div>

    <!-- Right Preview Area -->
    <div class="flex-1 bg-[#1a1a1a] rounded-2xl border border-gray-800 flex items-center justify-center relative overflow-hidden">
      
      <!-- Empty State -->
      <div v-if="!currentResult && !isGenerating" class="flex flex-col items-center justify-center text-gray-600">
        <div class="i-carbon-video text-6xl mb-4 opacity-20"></div>
        <p class="text-sm">生成的视频将在这里播放</p>
      </div>

      <!-- Loading State -->
      <div v-if="isGenerating" class="flex flex-col items-center justify-center">
        <div class="relative w-24 h-24 mb-4">
          <div class="absolute inset-0 border-4 border-gray-700 rounded-full"></div>
          <div class="absolute inset-0 border-4 border-yellow-400 rounded-full border-t-transparent animate-spin"></div>
        </div>
        <p class="text-gray-400 animate-pulse">视频渲染中...</p>
      </div>

      <!-- Result Video -->
      <div v-if="currentResult" class="w-full h-full p-4 flex items-center justify-center relative group">
        <video :src="currentResult" controls loop autoplay class="max-w-full max-h-full rounded-lg shadow-2xl"></video>
        
        <div class="absolute bottom-8 flex gap-3 opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">
          <button class="flex items-center gap-2 px-4 py-2 bg-yellow-400 text-black rounded-full hover:bg-yellow-300 transition-colors font-medium">
            <div class="i-carbon-download"></div>
            <span class="text-xs">下载视频</span>
          </button>
        </div>
      </div>

    </div>
  </div>
</template>
