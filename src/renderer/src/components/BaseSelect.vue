<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  modelValue: {
    type: [String, Number, Object],
    default: ''
  },
  options: {
    type: Array,
    default: () => []
  },
  placeholder: {
    type: String,
    default: '请选择'
  },
  icon: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue'])

const isOpen = ref(false)
const containerRef = ref(null)

const selectedOption = computed(() => {
  return props.options.find((opt) => opt.value === props.modelValue)
})

const selectedLabel = computed(() => {
  return selectedOption.value ? selectedOption.value.label : props.placeholder
})

const toggleDropdown = () => {
  isOpen.value = !isOpen.value
}

const selectOption = (option) => {
  emit('update:modelValue', option.value)
  isOpen.value = false
}

const handleClickOutside = (event) => {
  if (containerRef.value && !containerRef.value.contains(event.target)) {
    isOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<template>
  <div ref="containerRef" class="relative group">
    <!-- Trigger -->
    <div
      class="w-full bg-[#1a1a1a] border border-gray-700 hover:border-gray-600 text-gray-200 text-sm rounded-lg p-3 flex items-center justify-between cursor-pointer transition-all"
      :class="{ 'border-yellow-400 ring-1 ring-yellow-400': isOpen }"
      @click="toggleDropdown"
    >
      <div class="flex items-center gap-2 truncate">
        <div v-if="icon" :class="[icon, 'text-gray-400 text-lg group-hover:text-yellow-400 transition-colors']"></div>
        <span>{{ selectedLabel }}</span>
      </div>
      <div
        class="text-gray-500 group-hover:text-yellow-400 transition-colors"
        :class="{ 'text-yellow-400': isOpen }"
      >
        <div
          class="i-carbon-chevron-down text-lg transition-transform duration-200"
          :class="{ 'rotate-180': isOpen }"
        ></div>
      </div>
    </div>

    <!-- Dropdown List -->
    <transition
      enter-active-class="transition duration-100 ease-out"
      enter-from-class="transform scale-95 opacity-0"
      enter-to-class="transform scale-100 opacity-100"
      leave-active-class="transition duration-75 ease-in"
      leave-from-class="transform scale-100 opacity-100"
      leave-to-class="transform scale-95 opacity-0"
    >
      <div
        v-if="isOpen"
        class="absolute z-50 w-full mt-1 bg-[#1a1a1a] border border-gray-700 rounded-lg shadow-xl overflow-hidden max-h-60 overflow-y-auto py-1"
      >
        <div
          v-for="option in options"
          :key="option.value"
          class="px-3 py-2 text-sm text-gray-300 hover:bg-yellow-400 hover:text-black cursor-pointer transition-colors flex items-center justify-between group/item"
          :class="{ 'bg-yellow-400/10 text-yellow-400': modelValue === option.value }"
          @click="selectOption(option)"
        >
          <span>{{ option.label }}</span>
          <div v-if="modelValue === option.value" class="i-carbon-checkmark text-base"></div>
        </div>

        <div v-if="options.length === 0" class="px-3 py-4 text-center text-gray-500 text-xs">
          暂无选项
        </div>
      </div>
    </transition>
  </div>
</template>
