# Design: WeChat AI Assistant

## 1. Architecture
应用采用标准的 Electron 主进程-渲染进程架构。

- **Main Process (Node.js)**:
  - **Notification Listener**: 负责监听系统级微信通知。
  - **Automation Engine**: 封装 RobotJS / Nut.js / PyAutoGUI (通过子进程)，负责窗口控制、模拟键盘鼠标操作、OCR/无障碍读取。
  - **LLM Service**: 负责与 OpenAI/Anthropic API 通信。
  - **Config Manager**: 负责本地配置的读写 (`electron-store`)。
  - **Window Manager**: 负责管理主设置窗口和悬浮窗的生命周期。

- **Renderer Process (React/Vue/HTML)**:
  - **Settings UI**: 全局配置和联系人管理界面。
  - **Floating UI**: 半自动模式的悬浮提示和快捷回复选择界面。

## 2. Data Model & Interfaces

```typescript
// 联系人配置
interface ContactConfig {
  id: string; // 联系人名称/备注
  enabled: boolean;
  mode: 'auto' | 'semi-auto';
  prompt: string;
  sendStrategy?: 'global' | 'clipboard' | 'idle_send' | 'force_send';
}

// 全局配置
interface GlobalConfig {
  apiProvider: 'openai' | 'anthropic';
  apiKey: string;
  modelName: string;
  defaultSendStrategy: 'clipboard' | 'idle_send' | 'force_send';
  contacts: ContactConfig[];
}

// 消息事件
interface MessageEvent {
  sender: string;
  content: string;
  timestamp: number;
}
```

## 3. Data Flow & Interaction
**全自动回复流程**:
1. 微信收到消息 -> 触发系统通知。
2. Main Process `Notification Listener` 捕获发件人 `Sender` 和内容 `Content`。
3. 查询 `Config Manager`，发现 `Sender` 配置为 `auto` 模式。
4. 调用 `LLM Service` 生成回复。
5. 根据 `sendStrategy`，调用 `Automation Engine` 执行发送（可能等待空闲）或复制到剪贴板。

**半自动回复流程**:
1. 微信收到消息 -> 触发系统通知。
2. 匹配配置为 `semi-auto`。
3. `LLM Service` 生成多个候选回复。
4. Main Process 通知 `Window Manager` 显示 `Floating UI`，传递候选数据。
5. 用户在 `Floating UI` 点击某个候选回复。
6. IPC 通知 Main Process，调用 `Automation Engine` 执行发送或复制。

## 4. Error Handling
- **API 请求失败**: 悬浮窗提示网络错误，不执行任何自动化发送。
- **UI 自动化定位失败**: 如果无法准确聚焦微信窗口或找到联系人，回退到“仅复制到剪贴板”模式，并弹窗提示用户。
- **通知监听权限缺失**: 在应用启动时检查系统通知/辅助功能权限，若缺失则引导用户前往系统设置开启。