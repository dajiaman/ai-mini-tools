<script setup>
import { ref, computed } from 'vue'
import { useTaskStore } from '../stores/tasks'
import ImagePreviewModal from '../components/ImagePreviewModal.vue'

const taskStore = useTaskStore()
const activeCategory = ref('all')

const showPreview = ref(false)
const previewSrc = ref('')

const openPreview = (src) => {
  previewSrc.value = src
  showPreview.value = true
}

const assets = computed(() => {
  let list = taskStore.assets

  if (activeCategory.value === 'image') {
    list = list.filter((t) => ['text-to-image', 'image-edit', 'image-import'].includes(t.type))
  } else if (activeCategory.value === 'video') {
    list = list.filter((t) => ['video-generation', 'video-import'].includes(t.type))
  }

  return list.map((t) => ({
    ...t,
    mediaType: ['text-to-image', 'image-edit', 'image-import'].includes(t.type) ? 'image' : 'video'
  }))
})

const deleteAsset = async (id) => {
  if (confirm('确定要删除这个素材吗？')) {
    await taskStore.removeAsset(id)
  }
}

const downloadAsset = async (asset) => {
  if (window.api && window.api.exportFile) {
    try {
      const success = await window.api.exportFile(asset.result)
      if (success) {
        // Optional: Show success toast
      }
    } catch (e) {
      console.error('Download failed', e)
      alert('下载失败')
    }
  } else {
    // Fallback for web
    const link = document.createElement('a')
    link.href = asset.result
    link.download = `download-${asset.id}.${asset.mediaType === 'image' ? 'png' : 'mp4'}`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }
}

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getCategoryLabel = (type) => {
  switch (type) {
    case 'text-to-image':
      return '文生图'
    case 'image-edit':
      return '修图'
    case 'video-generation':
      return '视频'
    case 'image-import':
      return '导入图片'
    case 'video-import':
      return '导入视频'
    default:
      return type
  }
}

const fileInput = ref(null)

const triggerUpload = () => {
  fileInput.value.click()
}

const handleFileUpload = async (event) => {
  const files = Array.from(event.target.files)
  if (!files.length) return

  for (const file of files) {
    try {
      // Determine type
      let type = 'image-import'
      if (file.type.startsWith('video/')) {
        type = 'video-import'
      } else if (!file.type.startsWith('image/')) {
        continue // Skip non-image/video files
      }

      // Use electron API if available to copy file
      // In renderer, file.path gives the absolute path in Electron
      let resultPath = ''
      let newId = crypto.randomUUID()

      if (window.api && window.api.importFile && file.path) {
        const result = await window.api.importFile(file.path, type)
        resultPath = result.path
        newId = result.id
      } else if (window.api && window.api.importFileBuffer) {
        // Fallback: try to read file as ArrayBuffer and save via importFileBuffer API
        // This is useful when file.path is not available (e.g. web browser drag & drop, or some electron contexts)
        const arrayBuffer = await file.arrayBuffer()
        const result = await window.api.importFileBuffer(arrayBuffer, file.name)
        resultPath = result.path
        newId = result.id
      } else {
        // Fallback for web mode (not persistent)
        resultPath = URL.createObjectURL(file)
      }

      // Add to store
      taskStore.addAsset({
        id: newId,
        type: type,
        prompt: file.name, // Use filename as prompt/title
        status: 'completed',
        result: resultPath,
        createdAt: new Date().toISOString()
      })
    } catch (e) {
      console.error('Failed to import file', e)
      alert(`导入失败: ${file.name}`)
    }
  }

  // Reset input
  if (fileInput.value) fileInput.value.value = ''
}
</script>

<template>
  <div class="h-full flex flex-col overflow-hidden">
    <div class="flex items-center justify-between mb-6 shrink-0">
      <div class="flex flex-col gap-4">
        <h2 class="text-xl font-bold text-gray-100 flex items-center gap-2">
          <div class="i-carbon-folder text-yellow-400"></div>
          素材库
        </h2>

        <!-- Category Tabs -->
        <div class="flex items-center gap-4">
          <div class="flex gap-2">
            <button
              class="px-4 py-1.5 rounded-full text-xs font-medium transition-colors"
              :class="
                activeCategory === 'all'
                  ? 'bg-yellow-400 text-black'
                  : 'bg-[#2d2d2d] text-gray-400 hover:text-gray-200'
              "
              @click="activeCategory = 'all'"
            >
              全部
            </button>
            <button
              class="px-4 py-1.5 rounded-full text-xs font-medium transition-colors"
              :class="
                activeCategory === 'image'
                  ? 'bg-yellow-400 text-black'
                  : 'bg-[#2d2d2d] text-gray-400 hover:text-gray-200'
              "
              @click="activeCategory = 'image'"
            >
              图片
            </button>
            <!--
            <button class="px-4 py-1.5 rounded-full text-xs font-medium transition-colors" :class="activeCategory === 'video'
                ? 'bg-yellow-400 text-black'
                : 'bg-[#2d2d2d] text-gray-400 hover:text-gray-200'
              " @click="activeCategory = 'video'">
              视频
            </button>
            -->
          </div>

          <div class="h-6 w-px bg-gray-700"></div>

          <input
            ref="fileInput"
            type="file"
            multiple
            accept="image/*"
            class="hidden"
            @change="handleFileUpload"
          />
          <button
            class="flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium bg-[#2d2d2d] text-gray-300 hover:text-white hover:bg-[#3d3d3d] transition-colors border border-gray-700 hover:border-gray-600"
            @click="triggerUpload"
          >
            <div class="i-carbon-upload"></div>
            上传素材
          </button>
        </div>
      </div>

      <div class="text-sm text-gray-500 self-start mt-1">共 {{ assets.length }} 个文件</div>
    </div>

    <div
      v-if="assets.length === 0"
      class="flex-1 flex flex-col items-center justify-center text-gray-600"
    >
      <div class="i-carbon-folder-off text-6xl mb-4 opacity-20"></div>
      <p>该分类下暂无素材</p>
    </div>

    <div
      v-else
      class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6 overflow-y-auto pb-6 pr-2 flex-1 content-start"
    >
      <div
        v-for="asset in assets"
        :key="asset.id"
        class="group bg-[#2d2d2d] rounded-xl shadow-lg border border-gray-800 overflow-hidden hover:border-yellow-400/50 transition-all relative flex flex-col h-[280px]"
      >
        <div
          class="aspect-square bg-[#1a1a1a] relative overflow-hidden flex items-center justify-center shrink-0 h-[200px]"
        >
          <img
            v-if="asset.mediaType === 'image'"
            :src="asset.result"
            class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            loading="lazy"
          />
          <video v-else :src="asset.result" class="w-full h-full object-cover" controls></video>

          <!-- Overlay Actions -->
          <div
            class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 pointer-events-none"
          >
            <div class="pointer-events-auto flex gap-2">
              <button
                v-if="asset.mediaType === 'image'"
                class="p-2 bg-white/10 backdrop-blur rounded-full text-white hover:bg-white/30 transition-colors"
                title="查看大图"
                @click="openPreview(asset.result)"
              >
                <div class="i-carbon-zoom-in text-lg"></div>
              </button>
              <button
                class="p-2 bg-blue-500/80 backdrop-blur rounded-full text-white hover:bg-blue-500 transition-colors"
                title="下载素材"
                @click="downloadAsset(asset)"
              >
                <div class="i-carbon-download text-lg"></div>
              </button>
              <button
                class="p-2 bg-red-500/80 backdrop-blur rounded-full text-white hover:bg-red-500 transition-colors"
                title="删除素材"
                @click="deleteAsset(asset.id)"
              >
                <div class="i-carbon-trash-can text-lg"></div>
              </button>
            </div>
          </div>
        </div>

        <div class="p-3">
          <div class="text-sm font-medium text-gray-200 truncate" :title="asset.prompt">
            {{ asset.prompt }}
          </div>
          <div class="flex justify-between items-center mt-2">
            <span
              class="text-[10px] text-black bg-yellow-400/80 px-2 py-0.5 rounded-full font-bold"
              >{{ getCategoryLabel(asset.type) }}</span
            >
            <span class="text-[10px] text-gray-500 font-mono">{{
              formatDate(asset.createdAt)
            }}</span>
          </div>
        </div>
      </div>
    </div>

    <ImagePreviewModal :show="showPreview" :src="previewSrc" @close="showPreview = false" />
  </div>
</template>
