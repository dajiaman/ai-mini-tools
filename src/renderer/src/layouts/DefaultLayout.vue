<template>
  <div class="flex h-screen w-screen bg-[#121212] text-gray-200 overflow-hidden font-sans">
    <!-- Sidebar -->
    <aside class="w-64 bg-[#1E1E1E] border-r border-gray-800 flex flex-col shadow-xl z-10">
      <div class="h-16 flex items-center px-6 border-b border-gray-800">
        <div class="i-carbon-machine-learning-model text-yellow-400 text-2xl mr-3"></div>
        <span class="font-bold text-lg tracking-tight text-gray-100">AI 工具箱</span>
      </div>

      <nav class="flex-1 p-4 space-y-2 overflow-y-auto">
        <div class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-3 mt-2">生成</div>

        <router-link :to="{ name: 'TextToImage' }"
          class="group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 text-gray-400 hover:bg-gray-800 hover:text-gray-100 [&.router-link-active]:bg-yellow-400/10 [&.router-link-active]:text-yellow-400">
          <div
            class="i-carbon-image text-lg transition-colors group-[.router-link-active]:text-yellow-400 text-gray-400 group-hover:text-gray-100">
          </div>
          <span class="font-medium text-sm">文生图</span>
        </router-link>

        <!-- Video Generation (Temporarily Hidden)
        <router-link :to="{ name: 'VideoGeneration' }"
          class="group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 text-gray-400 hover:bg-gray-800 hover:text-gray-100 [&.router-link-active]:bg-yellow-400/10 [&.router-link-active]:text-yellow-400">
          <div
            class="i-carbon-video text-lg transition-colors group-[.router-link-active]:text-yellow-400 text-gray-400 group-hover:text-gray-100">
          </div>
          <span class="font-medium text-sm">视频生成</span>
        </router-link>
        -->

        <div class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-3 mt-6">管理</div>

        <router-link :to="{ name: 'AssetLibrary' }"
          class="group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 text-gray-400 hover:bg-gray-800 hover:text-gray-100 [&.router-link-active]:bg-yellow-400/10 [&.router-link-active]:text-yellow-400">
          <div
            class="i-carbon-folder text-lg transition-colors group-[.router-link-active]:text-yellow-400 text-gray-400 group-hover:text-gray-100">
          </div>
          <span class="font-medium text-sm">素材库</span>
        </router-link>

        <router-link :to="{ name: 'TaskManager' }"
          class="group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 text-gray-400 hover:bg-gray-800 hover:text-gray-100 [&.router-link-active]:bg-yellow-400/10 [&.router-link-active]:text-yellow-400">
          <div
            class="i-carbon-list text-lg transition-colors group-[.router-link-active]:text-yellow-400 text-gray-400 group-hover:text-gray-100">
          </div>
          <span class="font-medium text-sm">任务管理</span>
        </router-link>

        <div class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-3 mt-6">系统</div>

        <router-link :to="{ name: 'Settings' }"
          class="group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 text-gray-400 hover:bg-gray-800 hover:text-gray-100 [&.router-link-active]:bg-yellow-400/10 [&.router-link-active]:text-yellow-400">
          <div
            class="i-carbon-settings text-lg transition-colors group-[.router-link-active]:text-yellow-400 text-gray-400 group-hover:text-gray-100">
          </div>
          <span class="font-medium text-sm">设置</span>
        </router-link>
      </nav>

      <div class="p-4 border-t border-gray-800">
        <div class="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-800 transition-colors cursor-pointer">
          <div
            class="w-8 h-8 rounded-full bg-yellow-400/20 flex items-center justify-center text-yellow-400 font-bold text-xs">
            U</div>
          <div class="flex flex-col">
            <span class="text-sm font-medium text-gray-200">用户</span>
            <span class="text-xs text-gray-500">免费版</span>
          </div>
        </div>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="flex-1 overflow-hidden relative flex flex-col bg-[#121212]">
      <!-- Header -->
      <header class="h-16 border-b border-gray-800 flex items-center justify-between px-8 shrink-0 bg-[#121212]">
        <h1 class="text-xl font-bold text-gray-100 flex items-center gap-2">
          {{ $route.meta.title }}
        </h1>
        <div class="flex items-center gap-4">
          <!-- Actions can go here -->
        </div>
      </header>

      <!-- Scrollable Content Area -->
      <div class="flex-1 overflow-hidden p-6 relative flex flex-col">
        <div class="flex-1 w-full mx-auto h-full overflow-hidden">
          <router-view></router-view>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(5px);
}
</style>
