import { db } from './database.ts';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import { LLMService } from './llmService.js';
import axios from 'axios';

const WEFLOW_API_BASE = 'http://127.0.0.1:5031';

export class MemoryManager {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private config: any;
  private activeTimers: Map<string, NodeJS.Timeout> = new Map();
  private batchTimer: NodeJS.Timeout | null = null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(store: any) {
    this.config = store.get('config');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    store.onDidChange('config', (newConfig: any) => {
      this.config = newConfig;
      this.setupBatchTimer();
    });
  }

  public start() {
    this.setupBatchTimer();
  }

  // Called when a new message is received
  public onNewMessage(contactId: string) {
    if (!this.config || this.config.memoryStrategy !== 'idle') return;

    // Reset idle timer for this contact
    const timeoutMs = (this.config.idleTimeoutMinutes || 5) * 60 * 1000;
    
    if (this.activeTimers.has(contactId)) {
      clearTimeout(this.activeTimers.get(contactId)!);
    }

    const timer = setTimeout(() => {
      this.extractMemoryForContact(contactId);
    }, timeoutMs);

    this.activeTimers.set(contactId, timer);
  }

  private setupBatchTimer() {
    if (this.batchTimer) {
      clearInterval(this.batchTimer);
      this.batchTimer = null;
    }

    if (!this.config || this.config.memoryStrategy !== 'batch') return;

    // Simple daily timer logic
    const checkInterval = 60 * 1000; // Check every minute
    this.batchTimer = setInterval(() => {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      
      if (currentTime === (this.config.batchTime || '03:00')) {
        this.runBatchExtraction();
      }
    }, checkInterval);
  }

  private async runBatchExtraction() {
    console.log('[MemoryManager] Running batch memory extraction...');
    if (!this.config || !this.config.contacts) return;

    for (const contact of this.config.contacts) {
      if (contact.enabled) {
        await this.extractMemoryForContact(contact.id);
      }
    }
  }

  private async extractMemoryForContact(contactId: string) {
    console.log(`[MemoryManager] Extracting memory for ${contactId}...`);
    try {
      // 1. Fetch recent messages (e.g., last 24h) from WeFlow
      // We'll approximate this by fetching the last 100 messages for simplicity in this demo
      const response = await axios.get(`${WEFLOW_API_BASE}/api/v1/messages?talker=${contactId}&limit=100`, { timeout: 5000 });
      if (!response.data || !response.data.success || !response.data.messages) return;

      // Filter messages from the last 24h
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
      const recentMessages = response.data.messages.filter((m: { createTime: number, isSelf: boolean, content?: string }) => m.createTime > oneDayAgo && m.content);
      if (recentMessages.length === 0) return;

      // Format chat history for LLM
      const chatHistory = recentMessages.map((m: { createTime: number, isSelf: boolean, content?: string }) => `[${new Date(m.createTime).toISOString()}] ${m.isSelf ? '我' : contactId}: ${m.content}`).join('\n');

      // 2. Call LLM to extract memories and relationships
      const extractionResult = await LLMService.extractMemory(chatHistory, contactId, this.config);
      
      if (!extractionResult) return;

      // 3. Process extracted memories (Write Guard)
      for (const memory of extractionResult.memories) {
        if (memory.level === 1) {
          // Objective fact - write directly
          await db.addEpisodicMemory(contactId, memory.summary, memory.importance, memory.emotionalTone, 'approved');
          console.log(`[MemoryManager] Auto-approved objective memory for ${contactId}: ${memory.summary}`);
        } else {
          // Subjective/Sensitive - pending review
          await db.addEpisodicMemory(contactId, memory.summary, memory.importance, memory.emotionalTone, 'pending_review');
          console.log(`[MemoryManager] Pending review for sensitive memory for ${contactId}: ${memory.summary}`);
        }
      }

      // Update relationship state if provided
      if (extractionResult.relationshipState && extractionResult.toneBoundary) {
        // Here we could also put relationship changes under review, but for now we update it.
        await db.upsertRelationshipState(contactId, extractionResult.relationshipState, extractionResult.toneBoundary);
      }

    } catch (error: unknown) {
      if (error instanceof Error) {
        console.error(`[MemoryManager] Error extracting memory for ${contactId}:`, error.message);
      }
    }
  }
}
