# Task Breakdown & Execution Board: WeChat AI Assistant

> This document is used by AI and developers to break down and track atomic tasks. Before starting coding, be sure to complete this checklist and check them off one by one during execution.

## Phase 1: Project Initialization & Infrastructure
- [x] Task 1.1: 初始化 Electron + React/Vue 项目骨架 (建议使用 electron-vite)。
- [x] Task 1.2: 配置 TailwindCSS 或其他 CSS 框架用于 UI 开发。
- [x] Task 1.3: 引入 `electron-store` 实现配置持久化，定义基础类型 (`GlobalConfig`, `ContactConfig`)。
- [x] Task 1.4: 封装 LLM API 调用服务 (支持 OpenAI 和 Anthropic)。

## Phase 2: Message Listener (消息监听)
- [x] Task 2.1: 在主进程实现基础的系统通知监听框架和 Mock 测试数据。
- [x] Task 2.2: (Mac) 实现基于 SQLite 的原生系统通知读取，使用 `sqlite3` CLI 穿透 WAL 缓存，解决新旧系统版本路径兼容和大小写匹配问题。
- [ ] Task 2.3: (Win) 引入或编写基于 C# 的 `Windows.UI.Notifications` 抓取插件。
- [ ] Task 2.4: 完善打包流程配置，确保跨平台编译隔离。
- [ ] Task 2.5: (可选增强) 探索在微信处于前台时的消息抓取方案 (OCR/无障碍)。

## Phase 3: UI Automation Engine (UI 自动化发送)
- [x] Task 3.1: 调研并选型合适的 Node.js UI 自动化库 (如 `@nut-tree/nut-js` 或 `robotjs`)。
- [x] Task 3.2: 实现唤起/聚焦微信主窗口的功能。
- [x] Task 3.3: 实现通过快捷键搜索联系人的流程。
- [x] Task 3.4: 实现文本粘贴和发送动作。
- [ ] Task 3.5: 实现系统空闲检测机制 (用于 `idle_send` 策略)。

## Phase 4: Frontend Development (设置与悬浮窗)
- [x] Task 4.1: 开发主设置界面 (API Key, 自定义 Base URL, 模型, 默认策略)。
- [x] Task 4.2: 开发联系人管理界面 (添加/编辑/删除联系人，引入关系状态和边界控制记忆库)。
- [x] Task 4.3: 使用 `frontend-design` 技能设计并开发美观的半自动模式悬浮窗 (支持二次编辑、动态策略覆盖)。
- [x] Task 4.4: 建立主进程与渲染进程之间的 IPC 通信，串联业务流与配置落盘同步。

## Phase 5: Digital Clone (数字克隆与智能语料分析)
- [ ] Task 5.1: 前端 UI 增加“导入聊天记录分析”入口，支持 txt/json 文件上传。
- [ ] Task 5.2: 主进程实现文件解析和截断逻辑（防止 Token 超限）。
- [ ] Task 5.3: 设计专门的 `Analysis Prompt`，调用大模型分析聊天记录，提取双方关系、口头禅和边界。
- [ ] Task 5.4: 将分析结果自动回填到 React 前端的“关系状态”和“边界控制”表单中。

## Phase 6: Integration, Testing & Refinement
- [ ] Task 6.1: 联调全自动回复完整链路。
- [ ] Task 6.2: 联调半自动回复完整链路 (含悬浮窗交互)。
- [ ] Task 6.3: 测试在不同发送策略下的表现 (抢占焦点 vs 剪贴板)。
- [ ] Task 6.4: 处理异常边界情况 (API 失败、找不到窗口等)。
- [ ] Task 6.5: 跨平台 (Mac/Win) 打包与兼容性测试。