import { app, BrowserWindow, screen, dialog, Tray, Menu } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import isDev from 'electron-is-dev';
import Store from 'electron-store';
import { setupIpcHandlers, setupWorkflow } from './src/main/ipc/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const store = new Store();
let mainWindow;
let messageListener;
let tray = null;
let isQuitting = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false, // For simplicity in this demo, enable node in renderer
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, 'build', 'index.html'));
  }

  // 拦截关闭事件
  mainWindow.on('close', (event) => {
    if (isQuitting) {
      // 如果是真的在退出（例如托盘菜单点击了退出，或者按下了 Cmd+Q），则正常关闭
      return;
    }

    // 在 Windows 和 Mac 上都处理关闭逻辑
    const closeBehavior = store.get('closeBehavior');

    if (closeBehavior === 'minimize') {
      // 已经记住最小化到托盘
      event.preventDefault();
      mainWindow.hide();
      return;
    } else if (closeBehavior === 'quit') {
      // 已经记住直接退出
      return; // 正常走关闭流程
    }

    // 没有记住选择，弹窗询问
    event.preventDefault();
    dialog.showMessageBox(mainWindow, {
      type: 'question',
      buttons: ['最小化到系统托盘', '直接退出应用', '取消'],
      defaultId: 0,
      cancelId: 2,
      title: '确认退出',
      message: '您点击了关闭按钮',
      detail: '是否希望将应用最小化到系统托盘以保持微信消息监听？',
      checkboxLabel: '记住我的选择，不再询问',
      checkboxChecked: false,
    }).then(({ response, checkboxChecked }) => {
      if (response === 2) {
        // 取消
        return;
      }

      const behavior = response === 0 ? 'minimize' : 'quit';
      
      if (checkboxChecked) {
        store.set('closeBehavior', behavior);
      }

      if (behavior === 'minimize') {
        mainWindow.hide();
      } else {
        isQuitting = true;
        app.quit();
      }
    });
  });
}

async function createTray() {
  // 注意：在实际生产环境中，你需要准备一个托盘图标，例如 icon.png
  // 这里暂时用一个空的 NativeImage 占位，避免报错
  // const iconPath = path.join(__dirname, 'assets', 'tray-icon.png');
  // tray = new Tray(iconPath);
  
  // 简易处理：如果没有图标，Electron 会报异常。但作为脚手架，我们可以稍后放入图标
  // 由于我们目前没有图片文件，在 Mac 上使用系统内置图标作为权宜之计，Windows 上可能不可见
  try {
    const { nativeImage } = await import('electron');
    const icon = nativeImage.createEmpty();
    tray = new Tray(icon);
    
    const contextMenu = Menu.buildFromTemplate([
      { label: '打开主界面', click: () => mainWindow.show() },
      { type: 'separator' },
      { 
        label: '退出', 
        click: () => {
          isQuitting = true;
          app.quit();
        } 
      }
    ]);
    
    tray.setToolTip('微信智代 AI Assistant');
    tray.setContextMenu(contextMenu);

    tray.on('click', () => {
      mainWindow.show();
    });
  } catch(e) {
    console.warn('托盘创建失败（可能缺少图标文件）:', e);
  }
}

app.whenReady().then(async () => {
  createWindow();
  await createTray();

  // 打印配置保存路径
  console.log('====== 核心配置文件保存路径 ======');
  console.log(store.path);
  console.log('==================================');

  // Setup IPC Handlers (Data Storage)
  setupIpcHandlers(store);

  // Setup System Notification Listener and Automation Workflow
  messageListener = setupWorkflow(store, () => mainWindow);

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (mainWindow) {
      mainWindow.show();
    }
  });
});

// 在 macOS 上，Cmd+Q 会触发 before-quit
app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', function () {
  if (messageListener) {
    messageListener.stop();
  }
  // 在 Windows 下，如果最后一个窗口被关闭（且不是因为最小化到托盘），就退出
  if (process.platform !== 'darwin') app.quit();
});
