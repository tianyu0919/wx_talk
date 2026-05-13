import { PrismaClient } from '@prisma/client';
import path from 'path';
import { app } from 'electron';

class Database {
  private prisma: PrismaClient;

  constructor(dbPath?: string) {
    const defaultPath = app?.isPackaged 
      ? path.join(app.getPath('userData'), 'wechat_ai_memory.sqlite')
      : path.join(process.cwd(), 'wechat_ai_memory.sqlite');
    
    const finalPath = dbPath || defaultPath;
    console.log(`[Database] Initializing Prisma Client at: ${finalPath}`);
    
    process.env.DATABASE_URL = `file:${finalPath}`;
    this.prisma = new PrismaClient({});
  }

  // --- Specific CRUD Methods ---

  // Get Contact Profile & Relationship State combined
  public async getContactContext(contactId: string) {
    const profile = await this.prisma.contactProfile.findUnique({ where: { id: contactId } });
    const relationship = await this.prisma.relationshipState.findUnique({ where: { id: contactId } });
    const openLoops = await this.prisma.openLoops.findMany({ 
      where: { contact_id: contactId, status: 'open' } 
    });
    const recentEpisodes = await this.prisma.episodicMemory.findMany({
      where: { contact_id: contactId, status: 'approved' },
      orderBy: { created_at: 'desc' },
      take: 5
    });

    return {
      profile: profile ? {
        facts: JSON.parse(profile.facts || '[]'),
        preferences: JSON.parse(profile.preferences || '[]'),
        sensitive_topics: JSON.parse(profile.sensitive_topics || '[]')
      } : null,
      relationship: relationship || null,
      openLoops: openLoops || [],
      recentEpisodes: recentEpisodes || []
    };
  }

  // Add or Update Contact Profile
  public async upsertContactProfile(contactId: string, facts: string[], preferences: string[], sensitiveTopics: string[]) {
    return this.prisma.contactProfile.upsert({
      where: { id: contactId },
      update: {
        facts: JSON.stringify(facts),
        preferences: JSON.stringify(preferences),
        sensitive_topics: JSON.stringify(sensitiveTopics),
      },
      create: {
        id: contactId,
        facts: JSON.stringify(facts),
        preferences: JSON.stringify(preferences),
        sensitive_topics: JSON.stringify(sensitiveTopics),
      }
    });
  }

  // Add or Update Relationship State
  public async upsertRelationshipState(contactId: string, state: string, boundary: string, context: string = '') {
    return this.prisma.relationshipState.upsert({
      where: { id: contactId },
      update: {
        relationship_state: state,
        tone_boundary: boundary,
        recent_context: context,
      },
      create: {
        id: contactId,
        relationship_state: state,
        tone_boundary: boundary,
        recent_context: context,
      }
    });
  }

  // Add Episodic Memory
  public async addEpisodicMemory(contactId: string, summary: string, importance: number, emotionalTone: string, status: string = 'pending_review') {
    return this.prisma.episodicMemory.create({
      data: {
        contact_id: contactId,
        summary,
        importance,
        emotional_tone: emotionalTone,
        status
      }
    });
  }

  // Update Episodic Memory Status
  public async updateEpisodicMemoryStatus(id: number, status: string) {
    return this.prisma.episodicMemory.update({
      where: { id },
      data: { status }
    });
  }
  
  // Get Pending Memories
  public async getPendingMemories() {
    return this.prisma.episodicMemory.findMany({
      where: { status: 'pending_review' },
      orderBy: { created_at: 'desc' }
    });
  }
}

export const db = new Database();
