import { ipcMain } from 'electron';
import { MessageListener } from '../MessageListener.js';
import { LLMService } from '../llmService.js';
import { AutomationEngine } from '../AutomationEngine.js';
import { MemoryManager } from '../MemoryManager.ts';
import { db } from '../database.ts';

const defaultGlobalConfig = {
  apiProvider: 'openai',
  apiKey: '',
  apiUrl: '',
  modelName: 'gpt-4o',
  temperature: 0.7,
  defaultSendStrategy: 'clipboard',
  memoryStrategy: 'batch',
  idleTimeoutMinutes: 5,
  batchTime: '03:00',
  contacts: [
    {
      id: '李永康',
      enabled: true,
      mode: 'semi-auto',
      prompt: '你现在是我的贴身工作助手，请用专业、简练的语气回复，不要带有太多表情符号。',
      sendStrategy: 'idle_send'
    }
  ]
};

export function setupIpcHandlers(store) {
  ipcMain.handle('get-config', () => {
    return store.get('config') || defaultGlobalConfig;
  });

  ipcMain.handle('set-config', (_, newConfig) => {
    store.set('config', newConfig);
    return true;
  });

  ipcMain.handle('send-manual-reply', async (_, { sender, replyText, strategy }) => {
    console.log(`[Main Process] 收到前端手动确认发送指令: 发件人: ${sender}, 策略: ${strategy}`);
    if (strategy === 'clipboard') {
      const { clipboard } = await import('@nut-tree/nut-js');
      await clipboard.setContent(replyText);
      console.log('[Main Process] (策略: 仅复制) 回复内容已安全复制到系统剪贴板。');
    } else {
      console.log(`[Main Process] (策略: ${strategy}) 准备执行 UI 自动化发送流程...`);
      await AutomationEngine.sendWeChatMessage(sender, replyText);
    }
    return true;
  });

  ipcMain.handle('analyze-chat-history', async (_, { fileContent, contactName, config }) => {
    console.log(`[Main Process] 收到智能语料分析请求，联系人: ${contactName}，文本长度: ${fileContent.length}`);
    try {
      const result = await LLMService.analyzeChatHistory(fileContent, contactName, config);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Memory endpoints
  ipcMain.handle('get-pending-memories', async () => {
    return await db.getPendingMemories();
  });

  ipcMain.handle('approve-memory', async (_, id) => {
    await db.updateEpisodicMemoryStatus(id, 'approved');
    return true;
  });

  ipcMain.handle('reject-memory', async (_, id) => {
    await db.updateEpisodicMemoryStatus(id, 'rejected');
    return true;
  });
}

export function setupWorkflow(store, getMainWindow) {
  const messageListener = new MessageListener();
  messageListener.start();

  const memoryManager = new MemoryManager(store);
  memoryManager.start();

  messageListener.on('message', async (msg) => {
    console.log('\n----------------------------------------');
    console.log(`[Main Process] 收到系统通知转发: 发件人: ${msg.sender}, 内容: ${msg.content}`);
    
    // Notify memory manager for idle strategy
    memoryManager.onNewMessage(msg.senderId || msg.sender);

    const config = store.get('config') || defaultGlobalConfig;
    
    // 查找该联系人是否在配置列表中，且已启用规则
    const contactConfig = config.contacts.find(c => c.id === msg.sender);
    if (!contactConfig || !contactConfig.enabled) {
      console.log(`[Main Process] 联系人 ${msg.sender} 未配置或未启用 AI 接管，跳过。`);
      return;
    }

    // 1. 请求大模型生成回复
    console.log(`[Main Process] 正在请求 ${config.apiProvider} 大模型生成回复...`);
    const replyText = await LLMService.generateReply(msg.content, msg.sender, config);
    console.log(`[Main Process] ✨ AI 回复内容已生成: ${replyText}`);

    // 2. 根据策略进行自动化发送
    const strategy = contactConfig.sendStrategy === 'global' || !contactConfig.sendStrategy 
      ? config.defaultSendStrategy 
      : contactConfig.sendStrategy;

    if (contactConfig.mode === 'auto') {
      if (strategy === 'clipboard') {
        const { clipboard } = await import('@nut-tree/nut-js');
        await clipboard.setContent(replyText);
        console.log('[Main Process] (策略: 仅复制) 回复内容已安全复制到系统剪贴板。');
      } else {
        // idle_send 和 force_send 在目前原型中统一执行直接发送
        console.log(`[Main Process] (策略: ${strategy}) 准备执行 UI 自动化发送流程...`);
        await AutomationEngine.sendWeChatMessage(msg.sender, replyText);
      }
    } else {
      console.log('[Main Process] 半自动模式，等待用户确认...');
      // 通过 IPC 发给渲染进程展示悬浮窗候选
      const mainWindow = getMainWindow();
      if (mainWindow) {
        // 让前端弹窗展示，并将策略也一并传过去
        mainWindow.webContents.send('semi-auto-reply', { 
          sender: msg.sender, 
          reply: replyText,
          strategy: strategy
        });
      }
    }
  });

  // ====== 联调测试触发 ======
  // (已移除假数据 mock，现在完全依赖真实的系统通知)
  /* setTimeout(() => {
    messageListener.simulateMessage('李永康', '周末出来打球不？');
  }, 5000); */

  return messageListener;
}
