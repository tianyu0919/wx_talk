export interface MemoryProfile {
  facts: string[];
  preferences: string[];
  sensitive_topics: string[];
}

export interface RelationshipState {
  relationship_state: string;
  tone_boundary: string;
  recent_context: string;
}

export interface ContactConfig {
  id: string; // 联系人名称/备注
  enabled: boolean;
  mode: 'auto' | 'semi-auto';
  prompt: string; // 基础 System Prompt
  sendStrategy?: 'global' | 'clipboard' | 'idle_send' | 'force_send';
  // 基于 Memory Palace 架构引入的高级记忆属性
  profile?: MemoryProfile;
  relationship?: RelationshipState;
}

export interface GlobalConfig {
  apiProvider: 'openai' | 'anthropic';
  apiKey: string;
  apiUrl?: string;
  modelName: string;
  temperature?: number; // 大模型温度，0.0 - 2.0
  defaultSendStrategy: 'clipboard' | 'idle_send' | 'force_send';
  memoryStrategy?: 'idle' | 'batch';
  idleTimeoutMinutes?: number;
  batchTime?: string;
  contacts: ContactConfig[];
}

export interface MessageEvent {
  sender: string;
  content: string;
  timestamp: number;
}
