# Proposal: WeChat AI Assistant (微信智能回复助手)

## 1. Context & Problem Statement
*Describe the current state of the system. What problem is the user facing? Why do we need this feature?*
- **Current State**: 微信客户端本身不具备自动回复和接入大模型的能力。用户在工作或游戏中无法及时回复消息，或者希望使用特定“人格”来回复特定好友。
- **Pain Points**: 
  - 忙碌时漏回消息。
  - 回复重复或特定类型消息时效率低。
  - 希望有个性化的 AI 替身代为回复。

## 2. Value Proposition
*What are the benefits of building this feature?*
- 提供基于大模型的全自动/半自动微信消息回复能力。
- 支持针对不同好友/群组配置不同的 AI 人格和回复策略。
- 极大地提高消息处理效率，并增加趣味性。

## 3. Alternatives Considered
*What alternative solutions were considered before deciding on the final approach? Why were they rejected?*
- **Option A (Hook/内存注入)**: 体验最好，但封号风险极高，且跨平台开发成本巨大。(Rejected: 安全第一)
- **Option B (iPad 协议代理如 Wechaty)**: 开发快，但往往需要用户额外付费购买第三方 Token，且有一定封号风险。(Rejected: 成本和安全考虑)
- **Final Approach (Electron + UI自动化)**: 最安全（零封号风险），跨平台兼容性好。虽然体验略显笨重（需抢占焦点），但通过“空闲时发送”和“剪贴板”策略可以弥补。

## 4. Success Metrics
*How do we measure the success of this feature?*
- [ ] 能够成功在 Mac 和 Windows 上监听微信新消息通知。
- [ ] 能够准确读取微信聊天窗口内容作为上下文。
- [ ] 成功对接 OpenAI / Anthropic 协议的大模型 API。
- [ ] UI 自动化能够准确、稳定地将生成的回复发送出去或复制到剪贴板。
- [ ] 悬浮窗 UI 交互流畅、美观。