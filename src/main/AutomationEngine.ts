import { keyboard, Key, mouse, windowManager } from '@nut-tree/nut-js';
import { clipboard } from 'electron';
import os from 'os';

export class AutomationEngine {
  constructor() {
    // Configure nut-js
    keyboard.config.autoDelayMs = 100;
  }

  async focusWeChat() {
     // Implementation to focus WeChat window
     // This is OS specific and can be tricky. 
     // Using a shell command or specific window manager APIs might be needed.
     console.log('Focusing WeChat window...');
     if (os.platform() === 'darwin') {
         const { exec } = await import('child_process');
         exec('open -a WeChat');
     }
     // Add a slight delay to allow window to come to front
     await new Promise(r => setTimeout(r, 500));
  }

  async searchContact(contactName: string) {
     await this.focusWeChat();
     
     // Press Ctrl+F / Cmd+F
     const modifier = os.platform() === 'darwin' ? Key.LeftSuper : Key.LeftControl;
     
     await keyboard.pressKey(modifier, Key.F);
     await keyboard.releaseKey(modifier, Key.F);
     
     // Type contact name
     await keyboard.type(contactName);
     
     // Press Enter
     await new Promise(r => setTimeout(r, 500)); // wait for search results
     await keyboard.type(Key.Enter);
  }

  async sendText(text: string) {
      clipboard.writeText(text);
      
      // Press Ctrl+V / Cmd+V
      const modifier = os.platform() === 'darwin' ? Key.LeftSuper : Key.LeftControl;
      
      await keyboard.pressKey(modifier, Key.V);
      await keyboard.releaseKey(modifier, Key.V);
      
      // Press Enter
      await new Promise(r => setTimeout(r, 100));
      await keyboard.type(Key.Enter);
  }

  copyToClipboard(text: string) {
      clipboard.writeText(text);
      console.log('Copied to clipboard:', text);
  }
}
