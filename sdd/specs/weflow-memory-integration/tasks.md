# Implementation Tasks

## Phase 1: WeFlow Integration & Message Listener Replacement
-[x] 研究并确定 WeFlow 的 Node.js 模块集成方式或 HTTP API 调用方式。
-[x] 编写新的 `WeFlowMessageListener.ts`，替换现有的 macOS `log stream` 监听逻辑。
-[x] 在系统启动流程中整合 WeFlow 服务的初始化与启动。

## Phase 2: SQLite Memory Database Setup
-[x] 安装并配置 `sqlite3` 依赖。
-[x] 编写数据库初始化脚本，创建 `ContactProfile`, `RelationshipState`, `EpisodicMemory`, `OpenLoops` 四张表。
-[x] 编写基本的数据库 CRUD 操作封装层，供主进程调用。

## Phase 3: Auto-Capture Logic & Configuration
-[x] 在前端配置页面新增“记忆提取策略”选项（策略 A 空闲期 / 策略 B 定时）。
-[x] 在主进程中实现策略 A 的计时器逻辑，检测会话空闲并触发提取。
-[x] 在主进程中实现策略 B 的定时任务逻辑（例如使用 `node-cron`），定时触发批量提取。
-[x] 编写调用 LLM 提取记忆的 Prompt 模板，要求模型区分记忆类别（客观事实 vs 敏感推测）。

## Phase 4: Write Guard & UI Integration
-[x] 实现后端的 Write Guard 逻辑：分类处理提取结果，敏感结果存入 `pending_review` 状态。
-[x] 在 React 前端增加“记忆审查面板”组件，通过 IPC 拉取并展示待审核的记忆。
-[x] 实现用户在前端“批准”、“修改”或“拒绝”记忆的交互逻辑，并同步更新 SQLite 数据库。

## Phase 5: Human-like Delay in Automation Engine
-[x] 在 `AutomationEngine` 发送逻辑前，增加计算拟人化延迟的函数（根据文本长度）。
-[x] 确保延迟过程中不阻塞主进程其他事件，延迟结束后执行原有的 `@nut-tree/nut-js` 发送动作。
