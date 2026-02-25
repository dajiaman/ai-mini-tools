import { defineStore } from 'pinia'
import { useStorage } from '@vueuse/core'

export const useTaskStore = defineStore('tasks', () => {
  const tasks = useStorage('ai-tools-tasks', [])
  const assets = useStorage('ai-tools-assets', [])

  const addTask = (task) => {
    const newTask = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      status: 'pending', // pending, processing, completed, failed
      ...task
    }
    tasks.value.unshift(newTask)
    return newTask
  }

  const addAsset = (asset) => {
    // Check if asset already exists to avoid duplicates
    const exists = assets.value.some((a) => a.id === asset.id)
    if (!exists) {
      assets.value.unshift(asset)
    }
  }

  const updateTaskStatus = async (id, status, result = null, error = null) => {
    const task = tasks.value.find((t) => t.id === id)
    if (task) {
      task.status = status
      if (result) {
        // Save to local if electron API is available
        if (window.api && window.api.saveImage) {
          try {
            const localPath = await window.api.saveImage(result, id)
            // Use custom protocol for local resources
            const fileUrl = `file://${localPath}`
            task.result = fileUrl

            // Auto add to assets when completed successfully
            addAsset({
              ...task,
              result: fileUrl,
              status: 'completed' // Ensure status is completed
            })
          } catch (e) {
            console.error('Failed to save image locally, using remote url', e)
            task.result = result
          }
        } else {
          task.result = result
        }
      }
      if (error) task.error = error
      task.updatedAt = new Date().toISOString()
    }
  }

  const removeTask = (id) => {
    const index = tasks.value.findIndex((t) => t.id === id)
    if (index !== -1) {
      tasks.value.splice(index, 1)
    }
  }

  const removeAsset = async (id) => {
    const index = assets.value.findIndex((a) => a.id === id)
    if (index !== -1) {
      const asset = assets.value[index]
      if (asset.result && window.api && window.api.deleteImage) {
        try {
          await window.api.deleteImage(asset.result)
        } catch (e) {
          console.error('Failed to delete local file', e)
        }
      }
      assets.value.splice(index, 1)
    }
  }

  const clearCompletedTasks = () => {
    tasks.value = tasks.value.filter((t) => t.status !== 'completed')
  }

  const clearAllTasks = () => {
    if (confirm('确定要清除所有任务吗？此操作不可恢复。')) {
      tasks.value = []
    }
  }

  return {
    tasks,
    assets,
    addTask,
    addAsset,
    updateTaskStatus,
    removeTask,
    removeAsset,
    clearCompletedTasks,
    clearAllTasks
  }
})
