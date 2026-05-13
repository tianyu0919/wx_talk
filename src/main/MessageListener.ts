import { EventEmitter } from 'events';
import axios from 'axios';

const WEFLOW_API_BASE = 'http://127.0.0.1:5031';
const POLL_INTERVAL = 3000; // Poll every 3 seconds

export class MessageListener extends EventEmitter {
  private isListening: boolean = false;
  private timer: NodeJS.Timeout | null = null;
  private lastSessionTimes: Map<string, number> = new Map();

  constructor() {
    super();
  }

  public async start() {
    if (this.isListening) return;
    this.isListening = true;
    console.log('[MessageListener] Starting WeFlow API polling...');

    // First, verify health and get initial state
    try {
      await axios.get(`${WEFLOW_API_BASE}/health`, { timeout: 2000 });
      console.log('[MessageListener] Connected to WeFlow API successfully.');
      await this.initSessionState();
      this.poll();
    } catch (error: unknown) {
      if (error instanceof Error) {
        console.error('[MessageListener] Failed to connect to WeFlow API. Please ensure WeFlow is running on port 5031.', error.message);
      }
      // We will still start polling in case WeFlow starts later
      this.poll();
    }
  }

  public stop() {
    this.isListening = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    console.log('[MessageListener] Stopped WeFlow API polling.');
  }

  private async initSessionState() {
    try {
      const response = await axios.get(`${WEFLOW_API_BASE}/api/v1/sessions`, { timeout: 3000 });
      if (response.data && response.data.success && response.data.sessions) {
        for (const session of response.data.sessions) {
          this.lastSessionTimes.set(session.username, session.lastTime);
        }
        console.log(`[MessageListener] Initialized state for ${response.data.sessions.length} sessions.`);
      }
    } catch (error: unknown) {
      if (error instanceof Error) {
        console.error('[MessageListener] Error initializing session state:', error.message);
      }
    }
  }

  private async poll() {
    if (!this.isListening) return;

    try {
      // 1. Get the latest sessions to see if there are any updates
      const response = await axios.get(`${WEFLOW_API_BASE}/api/v1/sessions`, { timeout: 3000 });
      if (response.data && response.data.success && response.data.sessions) {
        for (const session of response.data.sessions) {
          const prevTime = this.lastSessionTimes.get(session.username) || 0;
          
          if (session.lastTime > prevTime) {
            // Found a session with new messages
            await this.fetchNewMessages(session.username, session.displayName, prevTime);
            this.lastSessionTimes.set(session.username, session.lastTime);
          }
        }
      }
    } catch (error: unknown) {
      if (error instanceof Error) {
        // Only log if it's not a connection refused, to avoid spamming the console
        if ((error as NodeJS.ErrnoException).code !== 'ECONNREFUSED') {
           console.error('[MessageListener] Error polling sessions:', error.message);
        }
      }
    }

    // Schedule next poll
    this.timer = setTimeout(() => this.poll(), POLL_INTERVAL);
  }

  private async fetchNewMessages(talkerId: string, talkerName: string, prevTime: number) {
    try {
      // Fetch messages for this talker. WeFlow supports limit and format
      // We fetch a small limit assuming we poll frequently enough
      const response = await axios.get(`${WEFLOW_API_BASE}/api/v1/messages?talker=${talkerId}&limit=10`, { timeout: 3000 });
      if (response.data && response.data.success && response.data.messages) {
        // Messages are usually returned in some order. We need to filter those that are strictly newer than prevTime
        const newMessages = response.data.messages.filter((msg: { createTime: number, isSelf: boolean, content?: string }) => msg.createTime > prevTime && !msg.isSelf);
        
        // Sort them chronologically just in case
        newMessages.sort((a: { createTime: number }, b: { createTime: number }) => a.createTime - b.createTime);

        for (const msg of newMessages) {
          // We only care about text messages (type 1 in WeFlow original format? The doc says ChatLab TEXT is 0, but original might be 1. Let's assume content exists)
          if (msg.content) {
            this.emit('message', {
              sender: talkerName || talkerId,
              senderId: talkerId,
              content: msg.content,
              timestamp: msg.createTime
            });
          }
        }
      }
    } catch (error: unknown) {
      if (error instanceof Error) {
        console.error(`[MessageListener] Error fetching new messages for ${talkerName}:`, error.message);
      }
    }
  }

  // Fallback / Test method to simulate a message
  public simulateMessage(sender: string, content: string) {
     console.log(`[MessageListener] Simulating message from ${sender}: ${content}`);
     this.emit('message', {
       sender: sender,
       senderId: sender,
       content: content,
       timestamp: Date.now()
     });
  }
}
