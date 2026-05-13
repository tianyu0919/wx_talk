# 🤖 AI 专属工程架构与知识图谱 (AI Context Blueprint)

> **[SYSTEM PROMPT FOR ANY AI]**
> When you enter this repository to assist the user, you MUST first parse this file to understand the architecture, IPC interfaces, data flow, and exact module paths.
> This repository is a React + Electron application. Do NOT guess file names. Rely strictly on the routing map below.

---

## 1. 核心路由与深层模块映射 (Deep Module Map)
*通过此地图懒加载（Lazy Load）你需要修改的具体代码细节。*

### 🟢 [前端渲染层 (Renderer Process)]
- **UI 组件入口**: `src/renderer/` 和 `src/components/`
  - 核心状态管理: `src/hooks/useConfig.ts` (负责所有的配置持久化存取)
  - 样式规范: Tailwind CSS, 基础组件基于 `shadcn/ui` (位于 `src/components/ui/`)
- **核心业务页面**:
  - `src/components/settings/GlobalSettings.tsx` (大模型 API 配置面板)
  - `src/components/settings/ContactStrategy.tsx` (联系人白名单/半自动/全自动策略配置)
  - `src/components/SemiAutoModal.tsx` (捕获消息后，半自动模式下的弹窗审核与发送确认)

### 🔵 [后端主进程层 (Main Process)]
- **应用入口**: `main.js` (负责 BrowserWindow 创建、系统托盘、IPC 注册)
- **核心业务控制器 (`src/main/`)**:
  - `MessageListener.js/ts`: 顶层调度器。监听通知 -> 匹配策略 -> 触发 LLM -> 推送给前端或自动执行。
  - `macNotificationReader.js`: 极其底层的 `sqlite` 读取器，直接读取 macOS 的 `com.apple.notificationcenter` 获取微信弹窗内容，依赖 `sql.js` 和 `bplist-parser`。
  - `llmService.js`: 大语言模型 API 封装层，使用 `@anthropic-ai/sdk` 和 `openai` 处理自动回复生成的 Prompt 拼接。
  - `AutomationEngine.ts/js`: 桌面自动化执行器。依赖 `@nut-tree/nut-js`，通过模拟 `Cmd+F` 搜索、`Cmd+V` 粘贴和回车键来实现**微信无头发送**。

---

## 2. IPC 通信契约 (IPC Communication Contracts)
*如果你需要修改前后端通信逻辑，必须遵守以下 Channel 定义。*

### 前端 -> 主进程 (Renderer to Main)
- `ipcRenderer.invoke('get-config')` -> 返回 `electron-store` 中的全量配置
- `ipcRenderer.invoke('save-config', newConfig)` -> 保存配置到持久化存储
- `ipcRenderer.invoke('send-message', { contactName, text })` -> 触发 `AutomationEngine.sendText`
- `ipcRenderer.invoke('open-external', url)` -> 使用默认浏览器打开外部链接

### 主进程 -> 前端 (Main to Renderer)
- `mainWindow.webContents.send('new-message', { sender, content, timestamp })` -> 推送新捕获的系统微信通知
- `mainWindow.webContents.send('auto-reply-generated', { sender, originalMessage, replyText })` -> 推送 LLM 生成完毕的回复内容（用于半自动模式确认）

---

## 3. 数据流状态机 (Data Flow & State Machine)

```json
{
  "event": "MacNotificationReader_Emit",
  "payload": { "sender": "张三", "content": "在吗？" },
  "pipeline": [
    "1. MessageListener 拦截 payload",
    "2. 读取 electron-store 匹配 '张三' 的 ContactStrategy",
    {
      "if_strategy_is_auto": [
        "调用 llmService 生成回复",
        "调用 AutomationEngine 搜索 '张三' 并发送"
      ],
      "if_strategy_is_semi_auto": [
        "调用 llmService 生成回复",
        "通过 IPC 'auto-reply-generated' 推送给 Renderer",
        "渲染层唤起 SemiAutoModal",
        "等待用户点击 '直接发送' -> 发起 IPC 'send-message'"
      ]
    }
  ]
}
```

---

## 4. AI 调试与避坑指南 (AI Debugging Guidelines)
1. **MacOS 权限限制**: `MacNotificationReader` 在 macOS 15+ 会遇到强烈的 SIP (System Integrity Protection) 阻挡。读取 `DARWIN_USER_DIR/com.apple.notificationcenter` 时极易触发无权限。修改此处逻辑时，务必考虑 fallback 或弹窗提示用户授权 `Full Disk Access`。
2. **混合语言库**: `src/main/` 目录下同时存在 `.js` 和 `.ts`，修改主进程时，请先阅读对应文件，注意 `import()` 的动态加载规范（因为开启了 `type: module`）。
3. **NutJS 的焦点抢占**: `AutomationEngine` 模拟键鼠时，必须确保微信窗口处于最前（Foreground），否则按键会打到别的软件里。

> **AI 行动指令**: 
> 查阅完本蓝图后，如果你需要修改某个特定模块，请直接使用文件读取工具（Read Tool）深入该模块的源码，不要尝试猜测内部代码。
> 完整的全量代码上下文备份已打包在 `.ai/repomix-context.xml` 中，你也可以一次性读取它来获得所有代码定义。
