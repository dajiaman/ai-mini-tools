# AI 小工具 (AI Tools)

一个基于 Electron + Vue 3 构建的现代化 AI 生成工具应用，提供文生图、素材管理和任务追踪功能。

![App Icon](resources/icon.png)

## ✨ 主要功能

### 🎨 文生图 (Text to Image)
- **自定义提示词**：支持输入正向/负向提示词。
- **参数调整**：支持选择模型、调整生成数量等参数。
- **快捷标签**：内置常用风格标签（如动漫、赛博朋克、3D渲染等）。
- **实时预览**：生成过程中实时反馈状态。

### 📂 素材库 (Asset Library)
- **作品管理**：集中管理所有生成的图片和视频素材。
- **分类浏览**：支持按类型（图片/视频）筛选查看。
- **大图预览**：内置高性能图片预览组件，支持滚轮缩放、拖拽查看。
- **导入导出**：支持从本地导入素材或将生成结果导出到本地。

### 📝 任务管理 (Task Manager)
- **任务追踪**：实时查看任务状态（进行中/已完成/失败）。
- **历史记录**：保留所有生成记录，方便回溯。
- **一键清理**：支持清除已完成或所有任务记录。

### ⚙️ 系统设置
- **API 配置**：自定义 API Key 和 Endpoint。
- **持久化存储**：所有配置和任务记录自动保存。

## 🛠️ 技术栈

- **Core**: [Electron](https://www.electronjs.org/)
- **Frontend**: [Vue 3](https://vuejs.org/) + [Vite](https://vitejs.dev/)
- **State Management**: [Pinia](https://pinia.vuejs.org/) + [VueUse](https://vueuse.org/) (Persistence)
- **Styling**: [UnoCSS](https://unocss.dev/) (Atomic CSS engine)
- **Icons**: [Iconify](https://iconify.design/) (Carbon icons)
- **Build Tool**: [electron-vite](https://electron-vite.org/)

## 🚀 快速开始

### 环境要求
- Node.js (推荐 v16+)
- pnpm (推荐) 或 npm/yarn

### 安装依赖

```bash
pnpm install
```

### 开发模式

启动开发服务器（包含主进程和渲染进程的热重载）：

```bash
pnpm dev
```

### 构建应用

构建生产环境版本：

```bash
# 构建所有平台
pnpm build

# 仅构建 Windows
pnpm build:win

# 仅构建 macOS
pnpm build:mac

# 仅构建 Linux
pnpm build:linux
```

## 📁 项目结构

```
├── resources/           # 静态资源 (图标等)
├── src/
│   ├── main/           # Electron 主进程代码
│   ├── preload/        # 预加载脚本
│   └── renderer/       # Vue 渲染进程代码
│       ├── src/
│       │   ├── assets/     # 静态资源
│       │   ├── components/ # 通用组件 (BaseSelect, ImagePreviewModal)
│       │   ├── layouts/    # 页面布局
│       │   ├── router/     # 路由配置
│       │   ├── services/   # API 服务
│       │   ├── stores/     # Pinia 状态管理
│       │   └── views/      # 页面视图
│       └── index.html
├── electron.vite.config.mjs # Vite 配置
└── package.json
```

## 📄 许可证

[MIT License](LICENSE)
