import { exec } from 'child_process';
import os from 'os';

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
      // 动态导入 nut-js
      const { keyboard, Key, clipboard } = await import('@nut-tree/nut-js');
      
      // 调整键盘打字延迟，让动作更像人类，也为了等待微信 UI 响应
      keyboard.config.autoDelayMs = 100;

      const isMac = os.platform() === 'darwin';

      // 1. 唤起微信窗口
      if (isMac) {
        exec('open -a WeChat');
      } else {
        console.log('[AutomationEngine] Windows 环境下假设微信可被唤醒或已在前台。');
      }
      
      // 等待微信窗口弹出并获取焦点
      await new Promise(r => setTimeout(r, 1500));

      // 2. 激活搜索 (Mac: Cmd+F, Win: Ctrl+F)
      const modifier = isMac ? Key.LeftCmd : Key.LeftControl;
      await keyboard.pressKey(modifier, Key.F);
      await keyboard.releaseKey(modifier, Key.F);
      await new Promise(r => setTimeout(r, 800));

      // 3. 输入联系人名称 (使用剪贴板粘贴更稳定)
      await clipboard.setContent(contactName);
      await keyboard.pressKey(modifier, Key.V);
      await keyboard.releaseKey(modifier, Key.V);
      await new Promise(r => setTimeout(r, 1500));

      // 4. 按回车选中第一个联系人进入聊天界面
      await keyboard.pressKey(Key.Enter);
      await keyboard.releaseKey(Key.Enter);
      await new Promise(r => setTimeout(r, 800));

      // 5. 粘贴要发送的 AI 回复消息
      await clipboard.setContent(message);
      await keyboard.pressKey(modifier, Key.V);
      await keyboard.releaseKey(modifier, Key.V);
      await new Promise(r => setTimeout(r, 500));

      // 6. 回车发送
      await keyboard.pressKey(Key.Enter);
      await keyboard.releaseKey(Key.Enter);
      
      console.log('[AutomationEngine] ✅ 自动化消息发送完成！');
      return true;
    } catch (error) {
      console.error('[AutomationEngine] ❌ 自动化发送失败:', error);
      return false;
    }
  }
}
