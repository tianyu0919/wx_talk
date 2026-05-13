# WeFlow Memory Integration System Design

## Architecture Overview
系统将由以下几个核心模块组成：
1. **Message Listener (WeFlow Integration)**：作为数据输入源，取代现有的系统通知监听，通过 WeFlow 接口获取稳定、实时的消息流。
2. **Memory Engine (SQLite)**：作为长期记忆的本地存储后端，包含四张核心表：人物画像、关系状态、历史事件、未完成事项。
3. **Auto-Capture & Write Guard**：负责在指定时机（空闲期或定时批处理）调用 LLM 提取记忆，并执行分级写入策略（客观事实静默写入，敏感信息拦截审核）。
4. **LLM Reply Generator**：在收到新消息时，检索 Memory Engine 中的相关上下文，结合最新的消息和关系边界生成拟人化回复。
5. **Automation Engine (Sender)**：在生成的回复基础上增加随机拟人延迟，使用 `nut-js` 执行物理按键级的发送操作。

## Component Details

### 1. 监听模块 (WeFlow Integration)
- **接入方式**：直接在当前的 Electron App 中启用，通过调用 WeFlow 核心逻辑或其提供的本地 HTTP 服务，实时轮询或订阅新消息。
- **职责**：准确无误地抓取消息、发送者信息及时间戳。

### 2. 本地记忆库 (SQLite)
- **存储方案**：本地明文 SQLite 数据库，依托操作系统自身权限保护数据安全。
- **数据结构**：
  - `ContactProfile`: 联系人 ID、基础事实、喜好等。
  - `RelationshipState`: 联系人 ID、当前关系描述、语气边界指令。
  - `EpisodicMemory`: 事件 ID、联系人 ID、事件摘要、发生时间、重要性评分。
  - `OpenLoops`: 事项 ID、联系人 ID、待办内容、截止时间、状态（开启/完成）。

### 3. 记忆提取与写入守卫 (Auto-Capture & Write Guard)
- **提取策略 (可配置)**：
  - **策略 A (会话空闲)**：监听某联系人消息流，超过设定的 `idle_timeout`（如 5 分钟）无新消息，则触发提取任务。
  - **策略 B (定时批处理)**：在设定的 `batch_time`（如每日 03:00），批量处理过去 24 小时的增量聊天记录进行提取。
- **分级审核机制**：
  - LLM 在提取记忆时，需同时输出该记忆的“敏感级别”或“类别”。
  - **Level 1 (客观事实/Episodic)**：直接写入 SQLite。
  - **Level 2 (情感/隐私/关系变动)**：存入临时表或状态置为 `pending_review`，并通过 UI 触发弹窗/角标，等待用户在前端 Dashboard 中点击确认后方可正式生效。

### 4. 拟人化发送机制 (Automation Engine)
- **延迟策略**：计算即将发送文本的长度，按照预设的人类打字速度（如 60-100 字/分钟）计算出合理的随机延迟时间。
- **执行发送**：等待延迟结束后，调用 `nut-js` 将文本写入剪贴板并模拟粘贴、回车。
