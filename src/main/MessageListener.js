import { EventEmitter } from 'events';
import { exec } from 'child_process';
import os from 'os';

export class MessageListener extends EventEmitter {
  constructor() {
    super();
    this.isListening = false;
    this.childProcess = null;
  }

  async start() {
    if (this.isListening) return;
    this.isListening = true;
    console.log('[MessageListener] 开始监听系统通知...');

    if (os.platform() === 'darwin') {
      // macOS: 使用 SQLite 轮询通知中心
      const { MacNotificationReader } = await import('./macNotificationReader.js');
      this.reader = new MacNotificationReader();

      this.reader.on('message', (msg) => {
         console.log(`\n[MessageListener 捕获] 抓取到微信通知 -> 发件人: ${msg.sender}, 内容: ${msg.content}`);
         this.emit('message', {
           sender: msg.sender,
           content: msg.content,
           timestamp: Date.now()
         });
      });

      this.reader.on('error', (err) => {
        if (err.message === 'NO_ACCESS') {
           console.warn('\n======================================================');
           console.warn('[警告] 无法读取 macOS 通知中心数据库！');
           console.warn('你需要给当前终端（或者打包后的应用）授予"完全磁盘访问权限"。');
           console.warn('路径：系统设置 -> 隐私与安全性 -> 完全磁盘访问权限');
           console.warn('======================================================\n');
        }
      });

      await this.reader.start();
      
    } else if (os.platform() === 'win32') {
       console.log('[MessageListener] Windows 环境下需要调用 WinRT API 监听 Action Center。');
    }
  }

  stop() {
    if (this.reader && typeof this.reader.stop === 'function') {
      this.reader.stop();
      this.reader = null;
    }
    this.isListening = false;
    console.log('[MessageListener] 停止监听系统通知。');
  }

  /**
   * 模拟接收到微信消息（用于联调和测试）
   */
  simulateMessage(sender, content) {
     console.log(`[MessageListener] 模拟收到微信消息 -> 发件人: ${sender}, 内容: ${content}`);
     this.emit('message', {
       sender,
       content,
       timestamp: Date.now()
     });
  }
}
