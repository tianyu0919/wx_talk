# 变更与待办日志 (Changelog & Todo)

在这个文件中，AI 将记录重要的 Bug、待解决的技术债以及历史重大变更。
这相当于 AI 的“短期记忆”与“交接文档”。

## 🐛 待修复 Bug (Known Issues)

### 1. `MacNotificationReader` 找不到通知数据库文件
- **报错信息**: `[MacNotificationReader] 找不到通知数据库文件，请检查系统版本。`
- **问题分析**:
  - 当前系统为 macOS 15.x (Sequoia)，版本号 26.4.1。
  - 当前代码使用 `getconf DARWIN_USER_DIR` 来定位数据库。但在较新的 macOS 版本中，系统启用了极其严格的 SIP (System Integrity Protection) 限制，甚至在终端中执行 `find` 都会报 `Operation not permitted`。
  - **根本原因**: 可能是由于 macOS 版本更新导致路径发生变更，或者是 Node.js 进程没有被赋予“完全磁盘访问权限 (Full Disk Access)”。
- **下一步解决建议**:
  1. 验证新版 macOS 通知数据库的具体挂载路径（可能在 `/private/var/folder/...` 下隐藏更深）。
  2. 考虑在前端 UI 提供明确的引导，教用户如何赋予 App `Full Disk Access` 权限。
  3. 如果 SQLite 读取彻底被封死，可能需要研究备用方案（如 AppleScript 桥接读取、Accessibility API 监听微信窗口 UI 树）。

## 📝 历史变更记录 (Changelog)

- **[2026-05-13]**: 初始化 AI 上下文蓝图 (`.ai/` 目录)。拆分了架构、业务和待办日志，以便后续 AI 能够以“懒加载”方式快速理解项目结构。
