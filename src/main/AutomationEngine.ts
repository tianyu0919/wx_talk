import { clipboard } from 'electron';
import os from 'os';
import { exec } from 'child_process';
import util from 'util';

const execAsync = util.promisify(exec);

export class AutomationEngine {
  async focusWeChat() {
     console.log('Focusing WeChat window...');
     if (os.platform() === 'darwin') {
         await execAsync('open -a WeChat');
     }
     // Add a slight delay to allow window to come to front
     await new Promise(r => setTimeout(r, 500));
  }

  async searchContact(contactName: string) {
     await this.focusWeChat();
     
     if (os.platform() === 'darwin') {
       // macOS: Use AppleScript to reliably simulate Cmd+F and typing
       const script = `
         tell application "System Events"
           tell process "WeChat"
             set frontmost to true
             delay 0.2
             keystroke "f" using command down
             delay 0.2
             keystroke "${contactName}"
             delay 0.5
             key code 36 -- Enter key
           end tell
         end tell
       `;
       await execAsync(`osascript -e '${script}'`);
     } else {
       // Windows/Linux fallback: use nut.js (dynamically imported to avoid issues on macOS)
       const { keyboard, Key } = await import('@nut-tree/nut-js');
       await keyboard.pressKey(Key.LeftControl, Key.F);
       await keyboard.releaseKey(Key.LeftControl, Key.F);
       await keyboard.type(contactName);
       await new Promise(r => setTimeout(r, 500));
       await keyboard.type(Key.Enter);
     }
  }

  async sendText(text: string) {
      // 拟人化延迟计算：按人类打字速度 80 字/分钟，计算需要的时间。
      // 增加随机波动 +/- 20%
      const WPM = 80;
      const charsPerMs = (WPM * 2) / 60000; // 假设平均每字2个字符，每毫秒输入的字符数
      const baseDelayMs = text.length / charsPerMs;
      const randomFactor = 0.8 + Math.random() * 0.4; // 0.8 ~ 1.2
      const humanDelayMs = Math.min(Math.max(baseDelayMs * randomFactor, 500), 10000); // 最小500ms，最大10s

      console.log(`[AutomationEngine] 拟人化延迟: 等待 ${Math.round(humanDelayMs)}ms (文本长度: ${text.length})...`);
      await new Promise(r => setTimeout(r, humanDelayMs));

      clipboard.writeText(text);
      
      if (os.platform() === 'darwin') {
        // macOS: Use AppleScript to simulate Cmd+V and Enter
        const script = `
          tell application "System Events"
            tell process "WeChat"
              set frontmost to true
              delay 0.1
              keystroke "v" using command down
              delay 0.2
              key code 36 -- Enter key
            end tell
          end tell
        `;
        await execAsync(`osascript -e '${script}'`);
      } else {
        // Windows/Linux fallback
        const { keyboard, Key } = await import('@nut-tree/nut-js');
        await keyboard.pressKey(Key.LeftControl, Key.V);
        await keyboard.releaseKey(Key.LeftControl, Key.V);
        await new Promise(r => setTimeout(r, 100));
        await keyboard.type(Key.Enter);
      }
  }

  static async sendWeChatMessage(contactName: string, text: string) {
    const engine = new AutomationEngine();
    await engine.searchContact(contactName);
    await engine.sendText(text);
  }

  copyToClipboard(text: string) {
      clipboard.writeText(text);
      console.log('Copied to clipboard:', text);
  }
}
