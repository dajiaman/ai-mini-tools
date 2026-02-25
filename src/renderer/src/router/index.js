import { createRouter, createWebHashHistory } from 'vue-router'
import DefaultLayout from '../layouts/DefaultLayout.vue'
import TextToImage from '../views/TextToImage.vue'
import VideoGeneration from '../views/VideoGeneration.vue'
import AssetLibrary from '../views/AssetLibrary.vue'
import TaskManager from '../views/TaskManager.vue'
import Settings from '../views/Settings.vue'

const routes = [
  {
    path: '/',
    component: DefaultLayout,
    redirect: '/text-to-image',
    children: [
      {
        path: 'text-to-image',
        name: 'TextToImage',
        component: TextToImage,
        meta: { title: '文生图' }
      },
      {
        path: 'video',
        name: 'VideoGeneration',
        component: VideoGeneration,
        meta: { title: '视频生成' }
      },
      {
        path: 'assets',
        name: 'AssetLibrary',
        component: AssetLibrary,
        meta: { title: '素材库' }
      },
      {
        path: 'tasks',
        name: 'TaskManager',
        component: TaskManager,
        meta: { title: '任务管理' }
      },
      {
        path: 'settings',
        name: 'Settings',
        component: Settings,
        meta: { title: '设置' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

export default router
