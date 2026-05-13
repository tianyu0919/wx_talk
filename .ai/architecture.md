# 架构与技术栈蓝图 (Architecture Map)

## 🛠️ 核心技术栈

* **核心框架**: Electron (Node.js 后端) + Vite (前端构建) + React 19

* **语言**: TypeScript (主要) + JavaScript (主进程部分模块)

* **UI 框架**: TailwindCSS v4 + shadcn/ui + Framer Motion

* **数据库/存储**: `electron-store` (配置持久化), `sql.js` (读取 macOS SQLite 数据库)

* **AI 驱动**: `@anthropic-ai/sdk`, `openai`

* **桌面自动化**: `@nut-tree/nut-js` (模拟键盘/鼠标), `node-notifier`

## 📂 核心目录结构映射 (Repo Map)

```text
/wx_talk
├── main.js                  # Electron 主入口
├── package.json             # 依赖与脚本
├── sdd/                     # 早期设计文档与规范 (历史参考)
├── .ai/                     # 🧠 专属 AI 的上下文知识库
└── src/                     # 核心源码
    ├── main/                # 🖥️ Electron 主进程 (后端)
    │   ├── ipc/             # IPC 通信控制器目录
    │   ├── MessageListener.js/ts # 核心服务：消息监听与分发
    │   ├── macNotificationReader.js # 核心组件：轮询读取 macOS 通知 SQLite
    │   ├── llmService.js    # AI 服务：封装大模型 API 调用
    │   └── AutomationEngine.js/ts # 自动化引擎：模拟键鼠发送微信
    ├── renderer/            # 🌐 前端渲染进程页面
    ├── components/          # 🧩 前端 React 组件
    │   ├── ui/              # shadcn 基础 UI 组件 (不要手动修改，通过 CLI 添加)
    │   ├── layout/          # 布局组件 (如 Sidebar)
    │   └── settings/        # 设置面板组件 (全局设置、联系人策略)
    ├── hooks/               # React Hooks (如 useConfig)
    ├── lib/                 # 前端工具库 (utils.ts)
    └── types/               # TypeScript 类型定义
```

## 🔄 进程通信机制 (IPC)

前端 (React) 与后端 (Electron) 之间通过 IPC 进行通信。

* **配置数据流**: 前端通过 IPC 获取和保存 `electron-store` 中的配置。

* **消息事件流**: 主进程的 `MessageListener` 捕获到新消息后，通过 `mainWindow.webContents.send('new-message', msg)` 推送给前端。

* **自动化控制**: 前端点击“发送”时，通过 IPC 调用 `AutomationEngine`。

## ⚠️ 架构约束与规范

1. **纯前端逻辑 vs 系统级逻辑**:

   * 任何涉及文件读写、数据库读取、键鼠模拟的操作，**必须**写在 `src/main/` 并在主进程执行，通过 IPC 暴露给前端。

   * 前端只负责 UI 渲染和配置组装。
2. **组件引入规范**:

   * 前端样式采用 Tailwind，合并类名必须使用 `src/lib/utils.ts` 中的 `cn()` 方法。

