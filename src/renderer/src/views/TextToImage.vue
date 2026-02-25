<script setup>
import { ref, computed } from 'vue'
import { useTaskStore } from '../stores/tasks'
import { useSettingsStore } from '../stores/settings'
import api from '../services/api'
import ImagePreviewModal from '../components/ImagePreviewModal.vue'
import BaseSelect from '../components/BaseSelect.vue'

const prompt = ref('')

const model = ref('nano-banana')
const quantity = ref(1)
const isGenerating = ref(false)
const currentResult = ref(null) // Keep for backward compatibility or single display
const currentResults = ref([]) // Array to store multiple results
const error = ref(null)

// Mode: 'generate' or 'edit'
const mode = ref('generate')
const fileInput = ref(null)
const selectedFiles = ref([]) // Array of { file, preview, id, name }

const taskStore = useTaskStore()
const settingsStore = useSettingsStore()

const models = [{ label: 'Nano Banana', value: 'nano-banana' }]

// 模拟标签
const tags = ['动漫', '真实照片', '赛博朋克', '风景', '二次元', '3D渲染']

const addTag = (tag) => {
  prompt.value = prompt.value ? `${prompt.value}, ${tag}` : tag
}

const triggerFileUpload = () => {
  fileInput.value.click()
}

const processFiles = async (files) => {
  for (const file of files) {
    // Basic type check
    if (!file.type.startsWith('image/')) {
      continue
    }

    if (file.size > 10 * 1024 * 1024) {
      error.value = `图片 ${file.name} 大小不能超过 10MB`
      continue
    }

    // Avoid duplicates based on name and size as a simple check
    const isDuplicate = selectedFiles.value.some(
      (f) => f.name === file.name && f.file.size === file.size
    )
    if (isDuplicate) continue

    let previewUrl = ''
    if (window.api && window.api.importFile && file.path) {
      try {
        const result = await window.api.importFile(file.path, 'image-import')
        previewUrl = result.path
      } catch (e) {
        console.error('Failed to import file', e)
        // Fallback if import fails (though we want to avoid blob if possible)
        previewUrl = URL.createObjectURL(file)
      }
    } else {
      // Web environment or fallback
      previewUrl = URL.createObjectURL(file)
    }

    selectedFiles.value.push({
      file,
      preview: previewUrl,
      id: crypto.randomUUID(),
      name: file.name
    })
  }
  error.value = null
}

const handleFileChange = async (event) => {
  const files = Array.from(event.target.files)
  if (files.length > 0) {
    await processFiles(files)
  }
  // Reset input
  if (event.target) event.target.value = ''
}

const handleDrop = async (event) => {
  const files = Array.from(event.dataTransfer.files)
  if (files.length > 0) {
    await processFiles(files)
  }
}

const removeFile = (id) => {
  selectedFiles.value = selectedFiles.value.filter((f) => f.id !== id)
}

const clearAllFiles = () => {
  selectedFiles.value = []
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

const showLibraryModal = ref(false)
const showPreviewModal = ref(false)
const previewImage = ref('')

const openPreview = (imgUrl) => {
  previewImage.value = imgUrl
  showPreviewModal.value = true
}

const libraryImages = computed(() => {
  return taskStore.assets.filter((t) => {
    const isCompleted = t.status === 'completed' && t.result
    const isTypeMatch =
      t.type === 'text-to-image' || t.type === 'image-edit' || t.type === 'image-import'

    if (!isCompleted || !isTypeMatch) return false

    return true
  })
})

const selectFromLibrary = async (task) => {
  showLibraryModal.value = false
  if (!task.result) return

  try {
    // Show loading state if needed, or just wait
    const response = await fetch(task.result)
    const blob = await response.blob()
    const filename = `library-${task.id.slice(0, 8)}.png`
    const file = new File([blob], filename, { type: blob.type })

    selectedFiles.value.push({
      file,
      preview: task.result,
      id: crypto.randomUUID(),
      name: filename
    })
  } catch (err) {
    console.error('Failed to load image from library', err)
    error.value = '无法从素材库加载图片'
  }
}

const canGenerate = computed(() => {
  if (isGenerating.value) return false
  if (prompt.value.trim().length === 0) return false
  if (mode.value === 'edit' && selectedFiles.value.length === 0) return false
  return true
})

const generate = async () => {
  if (!settingsStore.apiKey) {
    error.value = '请先在设置中配置 API Key'
    return
  }

  isGenerating.value = true
  error.value = null
  currentResult.value = null
  currentResults.value = [] // Clear previous results to avoid layout conflict

  // Helper to parse API response
  const parseResponse = (response) => {
    let results = []
    if (response.data.data && Array.isArray(response.data.data)) {
      results = response.data.data.map((item) => item.url)
    } else if (response.data.url) {
      results = [response.data.url]
    } else if (response.data.candidates) {
      const candidate = response.data.candidates[0]
      if (candidate?.content?.parts?.[0]?.inlineData?.data) {
        const base64Data = candidate.content.parts[0].inlineData.data
        const mimeType = candidate.content.parts[0].inlineData.mimeType || 'image/png'
        results = [`data:${mimeType};base64,${base64Data}`]
      } else if (candidate?.content?.parts?.[0]?.text) {
        const text = candidate.content.parts[0].text
        if (text.startsWith('http')) {
          results = [text]
        }
      }
    }
    return results
  }

  const processTask = async (taskPayload, file = null) => {
    const task = taskStore.addTask(taskPayload)
    try {
      taskStore.updateTaskStatus(task.id, 'processing')
      let response

      if (mode.value === 'generate') {
        response = await api.generateImage(prompt.value, model.value, quantity.value)
      } else {
        response = await api.editImage(prompt.value, file, null, model.value, quantity.value)
      }

      const results = parseResponse(response)
      if (results.length === 0) {
        throw new Error('API 返回的数据格式不正确')
      }

      await taskStore.updateTaskStatus(task.id, 'completed', results[0])
      return results
    } catch (err) {
      const errorMessage = err.response?.data?.error?.message || err.message || '未知错误'
      taskStore.updateTaskStatus(task.id, 'failed', null, errorMessage)
      throw new Error(errorMessage)
    }
  }

  try {
    let allResults = []

    if (mode.value === 'generate') {
      const results = await processTask({
        type: 'text-to-image',
        prompt: prompt.value,
        mode: 'generate',
        model: model.value
      })
      allResults = results
    } else {
      // Edit mode: Process all selected files
      const promises = selectedFiles.value.map((item) =>
        processTask(
          {
            type: 'image-edit',
            prompt: prompt.value,
            mode: 'edit',
            model: model.value
          },
          item.file
        )
      )

      const resultsSettled = await Promise.allSettled(promises)
      let failureCount = 0

      resultsSettled.forEach((res) => {
        if (res.status === 'fulfilled') {
          allResults.push(...res.value)
        } else {
          failureCount++
          console.error(res.reason)
        }
      })

      if (failureCount > 0 && allResults.length > 0) {
        error.value = `部分生成失败: ${failureCount} 张失败`
      } else if (failureCount > 0 && allResults.length === 0) {
        throw new Error(`生成失败，共 ${failureCount} 张失败`)
      }
    }

    currentResults.value = allResults
    if (allResults.length > 0) {
      currentResult.value = allResults[0]
    }
  } catch (err) {
    console.error(err)
    error.value = err.message
  } finally {
    isGenerating.value = false
  }
}
</script>

<template>
  <div class="flex h-full gap-6">
    <!-- Left Control Panel -->
    <div class="w-[400px] flex flex-col gap-4 shrink-0 h-full overflow-y-auto pr-2">
      <!-- Tabs -->
      <div class="flex bg-[#2d2d2d] p-1 rounded-lg">
        <button
          class="flex-1 py-2 text-sm font-medium rounded-md transition-all"
          :class="
            mode === 'generate'
              ? 'bg-[#3d3d3d] text-white shadow-sm'
              : 'text-gray-400 hover:text-gray-200'
          "
          @click="mode = 'generate'"
        >
          生成图片
        </button>
        <button
          class="flex-1 py-2 text-sm font-medium rounded-md transition-all"
          :class="
            mode === 'edit'
              ? 'bg-[#3d3d3d] text-white shadow-sm'
              : 'text-gray-400 hover:text-gray-200'
          "
          @click="mode = 'edit'"
        >
          修改图片
        </button>
      </div>

      <!-- Upload Area (Only for Edit Mode) -->
      <div v-if="mode === 'edit'" class="flex flex-col gap-4">
        <input
          ref="fileInput"
          type="file"
          accept="image/png,image/jpeg"
          class="hidden"
          multiple
          @change="handleFileChange"
        />

        <!-- Always visible Upload Area -->
        <div class="flex flex-col gap-3">
          <div
            class="h-32 border-2 border-dashed border-gray-700 rounded-xl flex flex-col items-center justify-center text-gray-500 hover:bg-[#2d2d2d] hover:border-yellow-400/50 transition-colors cursor-pointer group"
            @click="triggerFileUpload"
            @dragover.prevent
            @drop.prevent="handleDrop"
          >
            <div
              class="i-carbon-cloud-upload text-3xl mb-2 group-hover:text-yellow-400 transition-colors"
            ></div>
            <span class="text-sm font-medium text-gray-300 group-hover:text-white transition-colors"
              >点击上传图片或拖拽到此处</span
            >
            <span class="text-xs text-gray-600 mt-1">支持多张图片上传</span>
          </div>

          <button
            class="w-full py-2.5 bg-[#2d2d2d] hover:bg-[#3d3d3d] text-gray-300 hover:text-white rounded-lg transition-colors flex items-center justify-center gap-2 border border-gray-700 hover:border-gray-600"
            @click="showLibraryModal = true"
          >
            <div class="i-carbon-folder"></div>
            <span class="text-sm font-medium">从素材库选择</span>
          </button>
        </div>

        <!-- Selected Files List (Below the upload area) -->
        <div v-if="selectedFiles.length > 0" class="flex flex-col gap-2">
          <div class="flex justify-between items-center px-1">
            <span class="text-xs text-gray-500">已选 {{ selectedFiles.length }} 张图片</span>
            <button
              class="text-xs text-red-400 hover:text-red-300 transition-colors"
              @click="clearAllFiles"
            >
              清空全部
            </button>
          </div>

          <div class="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
            <div
              v-for="file in selectedFiles"
              :key="file.id"
              class="relative aspect-square rounded-lg overflow-hidden border border-gray-700 group shrink-0 bg-[#1a1a1a]"
            >
              <img :src="file.preview" class="w-full h-full object-cover" />
              <div
                class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
              >
                <button
                  class="p-1.5 bg-red-500/80 rounded-full hover:bg-red-500 text-white transition-colors"
                  @click="removeFile(file.id)"
                >
                  <div class="i-carbon-trash-can text-xs"></div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Prompt Input -->
      <div class="bg-[#2d2d2d] rounded-xl p-4 flex flex-col gap-3">
        <div class="flex justify-between items-center">
          <label class="text-sm font-medium text-gray-300">描述词</label>
          <span
            class="text-xs text-gray-500 cursor-pointer hover:text-yellow-400"
            @click="prompt = ''"
            >清空</span
          >
        </div>
        <textarea
          v-model="prompt"
          class="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg p-3 text-sm text-gray-200 placeholder-gray-600 focus:border-yellow-400 focus:outline-none transition-colors resize-none h-32"
          :placeholder="mode === 'generate' ? '描述你想要生成的画面...' : '描述你想要修改的内容...'"
          @keydown.ctrl.enter="generate"
        ></textarea>

        <!-- Tags -->
        <div class="flex flex-wrap gap-2">
          <span class="text-xs text-gray-500 flex items-center">参考:</span>
          <button
            v-for="tag in tags"
            :key="tag"
            class="px-2 py-1 bg-[#3d3d3d] hover:bg-[#4d4d4d] text-xs text-gray-300 rounded-md transition-colors"
            @click="addTag(tag)"
          >
            {{ tag }}
          </button>
        </div>
      </div>

      <!-- Settings -->
      <div class="bg-[#2d2d2d] rounded-xl p-4 flex flex-col gap-4">
        <!-- Model Selection -->
        <div>
          <label class="text-sm font-medium text-gray-300 mb-2 block">模型选择</label>
          <BaseSelect
            v-model="model"
            :options="models"
            icon="i-carbon-model-alt"
            placeholder="请选择模型"
          />
        </div>

        <!-- Quantity Selection -->
        <div>
          <label class="text-sm font-medium text-gray-300 mb-2 block"
            >生成数量 <span class="text-yellow-400 font-mono ml-1">{{ quantity }}</span></label
          >
          <div class="relative h-6 flex items-center">
            <input
              v-model.number="quantity"
              type="range"
              min="1"
              max="10"
              step="1"
              class="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-yellow-400 hover:bg-gray-600 transition-colors z-10"
            />
            <div
              class="absolute inset-0 flex justify-between items-center pointer-events-none px-1"
            >
              <div
                v-for="n in 10"
                :key="n"
                class="w-1 h-1 rounded-full transition-colors"
                :class="n <= quantity ? 'bg-yellow-400' : 'bg-gray-600'"
              ></div>
            </div>
          </div>
          <div class="flex justify-between text-[10px] text-gray-500 font-mono px-0.5">
            <span>1</span>
            <span>10</span>
          </div>
        </div>
      </div>

      <!-- Generate Button -->
      <div class="mt-auto pt-2">
        <div v-if="error" class="text-xs text-red-400 mb-2 text-center">{{ error }}</div>
        <button
          :disabled="!canGenerate"
          class="w-full bg-yellow-400 hover:bg-yellow-300 text-black font-bold h-12 rounded-xl transition-all shadow-lg shadow-yellow-400/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2 relative overflow-hidden"
          @click="generate"
        >
          <!-- Loading Overlay/Spinner -->
          <div
            v-if="isGenerating"
            class="absolute inset-0 flex items-center justify-center gap-2 bg-yellow-400 text-black"
          >
            <div class="i-carbon-circle-dash animate-spin text-xl"></div>
            <span>处理中...</span>
          </div>

          <!-- Normal Content -->
          <div v-else class="flex items-center gap-2">
            <div :class="mode === 'generate' ? 'i-carbon-magic-wand' : 'i-carbon-edit'"></div>
            <span>{{ mode === 'generate' ? '生成图片' : '编辑图片' }}</span>
          </div>
        </button>
      </div>
    </div>

    <!-- Right Preview Area -->
    <div
      class="flex-1 bg-[#1a1a1a] rounded-2xl border border-gray-800 flex items-center justify-center relative overflow-hidden"
    >
      <!-- Empty State -->
      <div
        v-if="!currentResult && !isGenerating"
        class="flex flex-col items-center justify-center text-gray-600"
      >
        <div class="i-carbon-image text-6xl mb-4 opacity-20"></div>
        <p class="text-sm">生成的图片将在这里显示</p>
      </div>

      <!-- Loading State -->
      <div v-if="isGenerating" class="flex flex-col items-center justify-center">
        <div class="relative w-24 h-24 mb-4">
          <div class="absolute inset-0 border-4 border-gray-700 rounded-full"></div>
          <div
            class="absolute inset-0 border-4 border-yellow-400 rounded-full border-t-transparent animate-spin"
          ></div>
        </div>
        <p class="text-gray-400 animate-pulse">AI 正在绘制中... {{ generationTime }}</p>
      </div>

      <!-- Result Image -->
      <div v-if="currentResults.length > 0" class="w-full h-full p-4 overflow-y-auto">
        <!-- Single Image Display -->
        <div
          v-if="currentResults.length === 1"
          class="w-full h-full flex items-center justify-center relative group"
        >
          <img
            :src="currentResults[0]"
            class="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
          />

          <div
            class="absolute bottom-8 flex gap-3 opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0"
          >
            <button
              class="flex items-center gap-2 px-4 py-2 bg-black/60 backdrop-blur-md text-white rounded-full hover:bg-black/80 transition-colors"
              @click="openPreview(currentResults[0])"
            >
              <div class="i-carbon-zoom-in"></div>
              <span class="text-xs">查看大图</span>
            </button>
            <button
              class="flex items-center gap-2 px-4 py-2 bg-yellow-400 text-black rounded-full hover:bg-yellow-300 transition-colors font-medium"
            >
              <div class="i-carbon-download"></div>
              <span class="text-xs">下载</span>
            </button>
          </div>
        </div>

        <!-- Grid Display for Multiple Images -->
        <div v-else class="grid grid-cols-2 gap-4 h-full content-center">
          <div
            v-for="(img, idx) in currentResults"
            :key="idx"
            class="relative group aspect-square bg-[#2d2d2d] rounded-lg overflow-hidden flex items-center justify-center"
          >
            <img
              :src="img"
              class="w-full h-full object-cover transition-transform group-hover:scale-105"
            />
            <div
              class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2"
            >
              <button
                class="p-2 bg-white/10 rounded-full hover:bg-white/20 text-white"
                @click="openPreview(img)"
              >
                <div class="i-carbon-zoom-in text-lg"></div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Image Preview Modal -->
  <ImagePreviewModal
    :show="showPreviewModal"
    :src="previewImage"
    @close="showPreviewModal = false"
  />

  <!-- Library Selection Modal -->
  <Teleport to="body">
    <div
      v-if="showLibraryModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-8"
      @click.self="showLibraryModal = false"
    >
      <div
        class="bg-[#2d2d2d] w-full max-w-4xl h-[80vh] rounded-2xl flex flex-col border border-gray-700 shadow-2xl"
      >
        <div class="p-4 border-b border-gray-700 flex justify-between items-center shrink-0">
          <h3 class="text-lg font-bold text-gray-100 flex items-center gap-2">
            <div class="i-carbon-folder text-yellow-400"></div>
            选择素材
          </h3>
          <button
            class="text-gray-400 hover:text-white transition-colors"
            @click="showLibraryModal = false"
          >
            <div class="i-carbon-close text-xl"></div>
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-6">
          <div
            v-if="libraryImages.length === 0"
            class="flex flex-col items-center justify-center h-full text-gray-500"
          >
            <div class="i-carbon-folder-off text-4xl mb-2 opacity-50"></div>
            <p>该分类下暂无素材</p>
          </div>
          <div v-else class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            <div
              v-for="task in libraryImages"
              :key="task.id"
              class="group aspect-square bg-[#1a1a1a] rounded-lg overflow-hidden relative cursor-pointer border border-gray-700 hover:border-yellow-400 transition-all"
              @click="selectFromLibrary(task)"
            >
              <img
                :src="task.result"
                class="w-full h-full object-cover transition-transform group-hover:scale-110"
                loading="lazy"
              />
              <div
                class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
              >
                <span
                  class="text-xs text-white font-medium bg-black/50 px-2 py-1 rounded-full backdrop-blur mb-2"
                  >选择此图</span
                >
              </div>
              <div class="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1">
                <p class="text-[10px] text-gray-300 truncate">{{ task.prompt }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
