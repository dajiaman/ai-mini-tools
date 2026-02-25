<script setup>
import { ref } from 'vue'
import { useSettingsStore } from '../stores/settings'

const settingsStore = useSettingsStore()
const showToast = ref(false)
const showApiKey = ref(false)

const saveSettings = () => {
  // Pinia useStorage automatically saves to localStorage, so we just need to show feedback
  showToast.value = true
  setTimeout(() => {
    showToast.value = false
  }, 2000)
}
</script>

<template>
  <div class="max-w-3xl mx-auto pt-10 relative">
    <!-- Toast Notification -->
    <div
      v-if="showToast"
      class="fixed top-6 right-6 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2 animate-bounce-in z-50"
    >
      <div class="i-carbon-checkmark-filled text-xl"></div>
      <span class="font-medium">设置已保存</span>
    </div>

    <h2 class="text-2xl font-bold mb-8 text-gray-100 flex items-center gap-3">
      <div class="i-carbon-settings text-yellow-400"></div>
      系统设置
    </h2>

    <div class="bg-[#2d2d2d] p-8 rounded-2xl shadow-xl border border-gray-800">
      <h3 class="text-lg font-semibold mb-6 text-gray-200 border-b border-gray-700 pb-2">
        API 配置
      </h3>

      <div class="space-y-6">
        <div>
          <label class="block text-sm font-medium text-gray-300 mb-2">API Key</label>
          <div class="relative">
            <input
              v-model="settingsStore.apiKey"
              :type="showApiKey ? 'text' : 'password'"
              class="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg px-4 py-3 text-gray-200 focus:border-yellow-400 focus:outline-none transition-all placeholder-gray-600 pr-12"
              placeholder="设置您的api key.."
            />
            <button
              class="absolute inset-y-0 right-0 flex items-center px-4 text-gray-500 hover:text-gray-300 transition-colors focus:outline-none"
              @click="showApiKey = !showApiKey"
            >
              <div :class="showApiKey ? 'i-carbon-view-off' : 'i-carbon-view'"></div>
            </button>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-300 mb-2">API Endpoint</label>
          <div class="relative">
            <input
              v-model="settingsStore.apiEndpoint"
              type="text"
              class="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg px-4 py-3 text-gray-200 focus:border-yellow-400 focus:outline-none transition-all placeholder-gray-600"
            />
            <div class="absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
              <div class="i-carbon-link"></div>
            </div>
          </div>
        </div>

        <div class="pt-6 flex justify-end">
          <button
            class="bg-yellow-400 text-black px-6 py-2.5 rounded-lg hover:bg-yellow-300 transition-colors font-bold shadow-lg shadow-yellow-400/10 active:scale-95 transform duration-100"
            @click="saveSettings"
          >
            保存设置
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
