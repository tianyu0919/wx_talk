---
status: "completed"
---

# WeFlow Memory Integration Specification

## Overview
本规范详细定义了如何将 WeFlow 监听机制与 Memory Palace 的长期记忆管理理念整合到现有的微信智能助理中。核心目标是实现更稳定的消息抓取、具备长期记忆的智能回复以及安全拟人的自动化发送，同时提供灵活的配置与审核交互。

## Detailed Requirements

### 1. WeFlow 监听集成
- **一键启动**：系统启动时，静默拉起 WeFlow 监听服务（或直接集成其 Node.js 监听模块）。
- **消息流接入**：废弃 `log stream` 方式，改用 WeFlow 提供的本地 HTTP API（如 `http://127.0.0.1:5031`）获取实时消息数据。

### 2. SQLite 本地记忆库
- 在 Electron 主进程中引入 `sqlite3`。
- 初始化并维护四张核心数据表，采用明文存储。
  - `ContactProfile`
  - `RelationshipState`
  - `EpisodicMemory`
  - `OpenLoops`

### 3. 动态记忆提取 (Auto-Capture)
- 提供配置项允许用户在以下两种策略间切换：
  - **策略 A（会话空闲期触发）**：支持自定义空闲时间阈值（如 5 分钟），超时后自动整理最新一段会话，发送给大模型提取记忆。
  - **策略 B（定时批处理）**：支持指定具体时间（如 03:00），定时处理过去一天的增量数据。

### 4. 分级写入守卫 (Write Guard)
- 大模型提取出的“候选记忆”需包含分类标签（客观 vs 敏感/主观）。
- **客观事实**：自动写入数据库，无需人工干预。
- **敏感/主观推测**（如感情变化、关系状态改变）：拦截并进入待审核状态。
- **UI 交互**：前端提供一个类似“通知中心”或“记忆审查面板”的弹窗/页面，展示待审核的记忆，用户可选择“批准（写入）”、“修改后写入”或“拒绝（丢弃）”。

### 5. 拟人化延迟与发送
- 收到 LLM 生成的回复文本后，不立即调用 `AutomationEngine`。
- 根据文本长度和设定的人类打字速度（60-100 字/分钟）计算并执行随机等待延迟。
- 延迟结束后，继续使用现有的 `@nut-tree/nut-js` 模拟物理按键（Cmd+V, Enter）完成发送。

## Acceptance Checklist
-[x] 成功替换 `log stream`，可通过 WeFlow 机制稳定获取微信消息。
-[x] SQLite 数据库成功初始化，包含 `ContactProfile`, `RelationshipState`, `EpisodicMemory`, `OpenLoops` 四张表。
-[x] 记忆提取策略 A（空闲期）和策略 B（定时批处理）均可正常配置并按预期触发 LLM 提取任务。
-[x] Write Guard 分级审查逻辑生效：客观事实直接入库，敏感记忆在前端成功展示并需人工确认后方可入库。
-[x] 自动发送前成功执行了基于文本长度的拟人化延迟。
