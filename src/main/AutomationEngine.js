import { exec } from 'child_process';
import os from 'os';
import util from 'util';
import { clipboard, dialog } from 'electron';

const execAsync = util.promisify(exec);

export class AutomationEngine {
  /**
   * 使用系统自动化接口，将消息发送给指定微信联系人
   * 延迟加载 nut-js，避免一启动应用就请求辅助功能权限
   * @param {string} contactName 联系人名称
   * @param {string} message 要发送的消息
   */
  static async sendWeChatMessage(contactName, message) {
    console.log(`[AutomationEngine] 准备发送消息给: ${contactName}`);
    
    try {
      const isMac = os.platform() === 'darwin';

      // 1. 唤起微信窗口
      if (isMac) {
        await execAsync('open -a WeChat');
      } else {
        console.log('[AutomationEngine] Windows 环境下假设微信可被唤醒或已在前台。');
      }
      
      // 等待微信窗口弹出并获取焦点
      await new Promise(r => setTimeout(r, 1500));

      // 拟人化延迟计算：按人类打字速度 80 字/分钟，计算需要的时间。
      // 增加随机波动 +/- 20%
      const WPM = 80;
      const charsPerMs = (WPM * 2) / 60000; // 假设平均每字2个字符，每毫秒输入的字符数
      const baseDelayMs = message.length / charsPerMs;
      const randomFactor = 0.8 + Math.random() * 0.4; // 0.8 ~ 1.2
      const humanDelayMs = Math.min(Math.max(baseDelayMs * randomFactor, 500), 10000); // 最小500ms，最大10s

      console.log(`[AutomationEngine] 拟人化延迟: 等待 ${Math.round(humanDelayMs)}ms (文本长度: ${message.length})...`);
      await new Promise(r => setTimeout(r, humanDelayMs));

      if (isMac) {
        // macOS: Use AppleScript to reliably simulate Cmd+F, Cmd+V, and typing
        
        // 复制联系人到剪贴板，用于搜索
        clipboard.writeText(contactName);
        let script = `
          tell application "System Events"
            tell process "WeChat"
              set frontmost to true
              delay 0.2
              keystroke "f" using command down
              delay 0.5
              keystroke "v" using command down
              delay 0.5
              key code 36 -- Enter key
            end tell
          end tell
        `;
        await execAsync(`osascript -e '${script}'`);
        
        // 留出时间让微信切换到该联系人聊天界面
        await new Promise(r => setTimeout(r, 800));
        
        // 复制消息到剪贴板
        clipboard.writeText(message);
        script = `
          tell application "System Events"
            tell process "WeChat"
              set frontmost to true
              delay 0.2
              keystroke "v" using command down
              delay 0.2
              key code 36 -- Enter key
            end tell
          end tell
        `;
        await execAsync(`osascript -e '${script}'`);
      } else {
        // Windows/Linux fallback: use nut.js
        const { keyboard, Key, clipboard: nutClipboard } = await import('@nut-tree/nut-js');
        keyboard.config.autoDelayMs = 100;
        
        const modifier = Key.LeftControl;
        await keyboard.pressKey(modifier, Key.F);
        await keyboard.releaseKey(modifier, Key.F);
        await new Promise(r => setTimeout(r, 800));

        await nutClipboard.setContent(contactName);
        await keyboard.pressKey(modifier, Key.V);
        await keyboard.releaseKey(modifier, Key.V);
        await new Promise(r => setTimeout(r, 1500));

        await keyboard.pressKey(Key.Enter);
        await keyboard.releaseKey(Key.Enter);
        await new Promise(r => setTimeout(r, 800));

        await nutClipboard.setContent(message);
        await keyboard.pressKey(modifier, Key.V);
        await keyboard.releaseKey(modifier, Key.V);
        await new Promise(r => setTimeout(r, 500));

        await keyboard.pressKey(Key.Enter);
        await keyboard.releaseKey(Key.Enter);
      }
      
      console.log('[AutomationEngine] ✅ 自动化消息发送完成！');
      return true;
    } catch (error) {
      console.error('[AutomationEngine] ❌ 自动化发送失败:', error);
      if (os.platform() === 'darwin' && error.message && error.message.includes('-10004')) {
        dialog.showErrorBox(
          '权限不足 (macOS 辅助功能)',
          '系统拒绝了自动化发送请求 (-10004)。\n\n请前往 macOS 的 "系统设置 -> 隐私与安全性 -> 辅助功能"，将您当前运行项目的终端或 IDE（例如 Trae, VSCode, iTerm）勾选允许。'
        );
      }
      return false;
    }
  }
}
