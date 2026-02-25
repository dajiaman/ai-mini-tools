<script setup>
import { useTaskStore } from '../stores/tasks'

const taskStore = useTaskStore()

const getStatusColor = (status) => {
  switch (status) {
    case 'completed': return 'text-green-400 bg-green-400/10'
    case 'processing': return 'text-yellow-400 bg-yellow-400/10'
    case 'failed': return 'text-red-400 bg-red-400/10'
    default: return 'text-gray-400 bg-gray-400/10'
  }
}

const getStatusText = (status) => {
  switch (status) {
    case 'completed': return '完成'
    case 'processing': return '进行中'
    case 'failed': return '失败'
    default: return '等待中'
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
</script>

<template>
  <div class="h-full flex flex-col">
    <div class="flex items-center justify-between mb-6 shrink-0">
      <h2 class="text-xl font-bold text-gray-100 flex items-center gap-2">
        <div class="i-carbon-list text-yellow-400"></div>
        任务管理
      </h2>
      <div class="flex gap-4">
        <button
          @click="taskStore.clearCompletedTasks()"
          class="text-xs text-gray-500 hover:text-yellow-400 transition-colors"
        >
          清除已完成
        </button>
        <button
          @click="taskStore.clearAllTasks()"
          class="text-xs text-gray-500 hover:text-red-400 transition-colors"
        >
          清除所有
        </button>
      </div>
    </div>

    <div class="bg-[#2d2d2d] rounded-xl shadow-lg border border-gray-800 overflow-hidden flex-1">
      <div class="overflow-y-auto h-full">
        <table class="w-full text-left text-sm text-gray-400">
          <thead class="bg-[#3d3d3d] text-gray-200 sticky top-0 z-10">
            <tr>
              <th class="px-6 py-4 font-semibold w-24">类型</th>
              <th class="px-6 py-4 font-semibold">描述</th>
              <th class="px-6 py-4 font-semibold w-32">状态</th>
              <th class="px-6 py-4 font-semibold w-40">时间</th>
              <th class="px-6 py-4 font-semibold w-24">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-700/50">
            <tr v-for="task in taskStore.tasks" :key="task.id" class="hover:bg-[#363636] transition-colors">
              <td class="px-6 py-4">
                 <div v-if="task.type === 'text-to-image'" class="i-carbon-image text-lg" title="文生图"></div>
                 <div v-else class="i-carbon-video text-lg" title="视频生成"></div>
              </td>
              <td class="px-6 py-4 max-w-xs truncate text-gray-300" :title="task.prompt">
                {{ task.prompt }}
                <div v-if="task.error" class="text-xs text-red-400 mt-1">{{ task.error }}</div>
              </td>
              <td class="px-6 py-4">
                <span class="px-2.5 py-1 rounded-full text-xs font-medium" :class="getStatusColor(task.status)">
                  {{ getStatusText(task.status) }}
                </span>
              </td>
              <td class="px-6 py-4 font-mono text-xs">{{ formatDate(task.createdAt) }}</td>
              <td class="px-6 py-4">
                <button @click="taskStore.removeTask(task.id)" class="text-gray-500 hover:text-red-400 transition-colors">
                  <div class="i-carbon-trash-can text-lg"></div>
                </button>
              </td>
            </tr>
            <tr v-if="taskStore.tasks.length === 0">
              <td colspan="5" class="px-6 py-12 text-center text-gray-600">
                暂无任务记录
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
