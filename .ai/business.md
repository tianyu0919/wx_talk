# 业务逻辑蓝图 (Business Logic)

本项目是一个微信 AI 助手，核心目标是：**无侵入地捕获微信消息 -> 结合 AI 思考 -> 自动或半自动回复**。

## 🌊 核心数据流 (Data Flow)

```mermaid
[微信收到消息] 
   --> 触发 macOS 系统通知 
   --> 写入 macOS 系统通知 SQLite 数据库
   --> `MacNotificationReader` 轮询数据库并解析 bplist 提取发送者和内容
   --> `MessageListener` 接收到消息
   --> 匹配 `ContactStrategy` (联系人策略配置)
       ├── 策略为“忽略”: 丢弃
       ├── 策略为“半自动”: 
       │   --> 交给 `llmService` 生成回复建议
       │   --> 推送到前端 UI `SemiAutoModal.tsx` 展示
       │   --> 用户点击“直接发送” -> 调用 `AutomationEngine`
       └── 策略为“全自动”:
           --> 交给 `llmService` 生成回复
           --> 直接调用 `AutomationEngine` 模拟键鼠发送
```

## 🧩 核心模块职责说明

### 1. 消息捕获模块 (`macNotificationReader.js`)
- **原理**：微信桌面版没有开放 API。我们通过读取 macOS 的 `com.apple.notificationcenter` 数据库来间接获取消息。
- **关键逻辑**：
  - 定位 SQLite 路径（`getconf DARWIN_USER_DIR` + `/com.apple.notificationcenter/db2/db`）。
  - 使用 `fs.readFileSync` 和 `sql.js` 轮询 `com.tencent.xinWeChat` 的最新记录。
  - 使用 `bplist-parser` 解析 Apple 二进制 Plist 格式，提取 `req.titl` (发送者) 和 `req.body` (内容)。

### 2. AI 思考模块 (`llmService.js`)
- **原理**：根据用户在前端配置的 System Prompt 和大模型 API Key（支持 OpenAI/Anthropic 格式），组装对话上下文，请求大模型。

### 3. 自动化发送模块 (`AutomationEngine.ts/js`)
- **原理**：因为微信没有发送 API，采用 `@nut-tree/nut-js` 库模拟真实人类操作。
- **关键逻辑**：
  1. 通过 node-notifier 唤起微信窗口（或模拟快捷键聚焦微信）。
  2. 模拟键盘输入（将 AI 生成的文本写入剪贴板并 Cmd+V 粘贴）。
  3. 模拟按下 `Enter` 键发送。

### 4. 前端配置中心 (`src/components/settings/`)
- **GlobalSettings**: 配置大模型 API 密钥、基础系统提示词、自动化延迟等。
- **ContactStrategy**: 为不同联系人设置不同的处理级别（黑名单、仅提示、半自动、全自动）。
