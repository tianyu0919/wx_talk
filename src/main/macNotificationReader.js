import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import initSqlJs from 'sql.js';
import bplist from 'bplist-parser';
import os from 'os';
import { EventEmitter } from 'events';

export class MacNotificationReader extends EventEmitter {
  constructor() {
    super();
    this.timer = null;
    this.lastRecordId = null;
    this.dbPath = null;
  }

  getDbPath() {
    try {
      const darwinVersion = os.release();
      const majorVersion = parseInt(darwinVersion.split('.')[0], 10);
      let macOSVersion = 'Unknown';
      
      if (majorVersion >= 24) macOSVersion = '15 Sequoia+';
      else if (majorVersion === 23) macOSVersion = '14 Sonoma';
      else if (majorVersion === 22) macOSVersion = '13 Ventura';
      else if (majorVersion === 21) macOSVersion = '12 Monterey';
      
      console.log(`[MacNotificationReader] 检测到系统: macOS ${macOSVersion} (Darwin ${darwinVersion})`);

      const homeDir = os.homedir();
      const newPath = path.join(homeDir, 'Library', 'Group Containers', 'group.com.apple.usernoted', 'db2', 'db');
      
      let oldPath = null;
      try {
        const baseDir = execSync('getconf DARWIN_USER_DIR').toString().trim();
        oldPath = path.join(baseDir, 'com.apple.notificationcenter', 'db2', 'db');
      } catch (e) {}

      if (fs.existsSync(newPath)) {
        console.log(`[MacNotificationReader] 适配到新版数据库路径: ${newPath}`);
        return newPath;
      }

      if (oldPath && fs.existsSync(oldPath)) {
        console.log(`[MacNotificationReader] 适配到旧版数据库路径: ${oldPath}`);
        return oldPath;
      }
      
      return null;
    } catch (e) {
      console.error('[MacNotificationReader] 获取通知数据库路径失败:', e);
      return null;
    }
  }

  async start() {
    this.dbPath = this.getDbPath();
    if (!this.dbPath || !fs.existsSync(this.dbPath)) {
      console.error('[MacNotificationReader] 找不到通知数据库文件，请检查系统版本。');
      return;
    }

    try {
      fs.accessSync(this.dbPath, fs.constants.R_OK);
    } catch (e) {
      console.error('[MacNotificationReader] 没有权限读取通知数据库！');
      this.emit('error', new Error('NO_ACCESS'));
      return;
    }

    console.log('[MacNotificationReader] 启动 macOS 通知数据库轮询(基于 sqlite3 CLI 穿透 WAL)，路径:', this.dbPath);
    
    await this.poll(true);
    this.timer = setInterval(() => this.poll(), 2000);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    console.log('[MacNotificationReader] 停止轮询。');
  }

  async poll(isInit = false) {
    try {
      // 使用系统自带的 sqlite3 命令行工具直接查询
      // 这种方式可以完美穿透读取到正在写入的 WAL (-wal) 缓存文件中的最新通知
      const query = `SELECT record.rec_id, hex(record.data), app.identifier FROM record JOIN app ON record.app_id = app.app_id WHERE LOWER(app.identifier) LIKE '%wechat%' OR LOWER(app.identifier) LIKE '%tencent%' ORDER BY record.delivered_date DESC LIMIT 5;`;
      const cmd = `sqlite3 "${this.dbPath}" "${query}"`;
      
      let output = '';
      try {
         output = execSync(cmd, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      } catch (e) {
         // 偶尔由于数据库被系统独占锁住导致查询失败，静默忽略，等待下一次轮询
         return;
      }

      if (!output) return;

      const lines = output.split('\n');
      const latestRecId = parseInt(lines[0].split('|')[0], 10);

      if (isInit) {
        this.lastRecordId = latestRecId;
        return;
      }

      const newMessages = [];
      
      for (const line of lines) {
        const parts = line.split('|');
        if (parts.length < 3) continue;
        
        const recId = parseInt(parts[0], 10);
        const hexData = parts[1];
        const identifier = parts[2];
        
        if (recId <= this.lastRecordId) break;

        try {
          const buffer = Buffer.from(hexData, 'hex');
          const parsed = await bplist.parseBuffer(buffer);
          const notifData = parsed[0];
          
          console.log('\n--- [DEBUG] 拦截到微信通知 ---');
          console.log('App Identifier:', identifier);
          console.log('Raw Data:', JSON.stringify(notifData.req, null, 2));
          console.log('------------------------------\n');
          
          const req = notifData.req;
          if (req) {
            const title = req.titl;
            const body = req.body;
            if (title && body) {
              newMessages.unshift({ sender: title, content: body, recId });
            }
          }
        } catch (e) {
          console.error('[MacNotificationReader] 解析通知 bplist 数据失败:', e.message);
        }
      }

      if (newMessages.length > 0) {
        this.lastRecordId = latestRecId;
        for (const msg of newMessages) {
          this.emit('message', msg);
        }
      }
    } catch (error) {
      console.error('[MacNotificationReader] 轮询数据库失败:', error);
    }
  }
}
