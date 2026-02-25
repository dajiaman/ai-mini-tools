<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  show: {
    type: Boolean,
    required: true
  },
  src: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['close'])

const scale = ref(1)

watch(
  () => props.show,
  (newVal) => {
    if (newVal) {
      scale.value = 1
    }
  }
)

const handleWheel = (e) => {
  // Prevent default scroll behavior
  e.preventDefault()

  // Determine scroll direction
  const delta = e.deltaY > 0 ? -0.1 : 0.1
  const newScale = scale.value + delta

  // Limit zoom range
  scale.value = Math.min(Math.max(0.1, newScale), 5)
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md p-4 animate-fade-in duration-200"
      @click.self="$emit('close')"
      @wheel="handleWheel"
    >
      <div class="relative max-w-full max-h-full flex items-center justify-center overflow-hidden">
        <img
          :src="src"
          class="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl transition-transform duration-75 ease-linear"
          :style="{ transform: `scale(${scale})` }"
        />
      </div>

      <!-- Zoom Controls -->
      <div class="absolute bottom-8 flex gap-4 bg-black/50 backdrop-blur-md px-4 py-2 rounded-full">
        <button
          class="text-gray-300 hover:text-white transition-colors"
          title="缩小"
          @click="scale = Math.max(0.1, scale - 0.25)"
        >
          <div class="i-carbon-zoom-out text-xl"></div>
        </button>
        <span class="text-sm font-mono text-gray-300 w-12 text-center"
          >{{ Math.round(scale * 100) }}%</span
        >
        <button
          class="text-gray-300 hover:text-white transition-colors"
          title="放大"
          @click="scale = Math.min(5, scale + 0.25)"
        >
          <div class="i-carbon-zoom-in text-xl"></div>
        </button>
        <div class="w-px bg-gray-600 mx-1"></div>
        <button
          class="text-gray-300 hover:text-white transition-colors"
          title="重置"
          @click="scale = 1"
        >
          <div class="i-carbon-reset text-xl"></div>
        </button>
      </div>

      <button
        class="absolute top-6 right-6 text-gray-400 hover:text-white transition-colors bg-black/50 p-2 rounded-full hover:bg-black/80"
        @click="$emit('close')"
      >
        <div class="i-carbon-close text-2xl"></div>
      </button>
    </div>
  </Teleport>
</template>

<style scoped>
.animate-fade-in {
  animation: fadeIn 0.2s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
