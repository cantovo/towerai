export type AgentId = 'qa' | 'compliance' | 'drafting' | 'quality';
export type ModelEngineId = 'wanxiang' | 'jisu' | 'jingyan';
export type ReasoningModeId = 'smart' | 'deep' | 'fast';

export interface AgentOption {
  id: AgentId;
  label: string;
  description: string;
  systemRole: string;
}

export interface ModelEngineOption {
  id: ModelEngineId;
  label: string;
  description: string;
  thinkingLevel: 'minimal' | 'medium' | 'high';
}

export interface ReasoningModeOption {
  id: ReasoningModeId;
  label: string;
  description: string;
  thinkingOverride?: 'minimal' | 'medium' | 'high';
  showThoughtProcess: boolean;
}

export interface KnowledgeBase {
  id: string;
  name: string;
  space: string;
  description: string;
}

export interface KnowledgeDocument {
  id: string;
  kbId: string;
  kbName: string;
  space: string;
  title: string;
  docCode: string;
  fileType: 'PDF' | 'DOCX' | 'XLSX' | 'MD';
  updatedAt: string;
  summary: string;
  content: string;
  tags: string[];
  isCustom?: boolean;
}

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  textContent?: string;
  base64Data?: string;
}

export interface CitationItem {
  docId: string;
  title: string;
  kbName: string;
  docCode: string;
  excerpt: string;
  score: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  thought?: string;
  citations?: CitationItem[];
  attachments?: AttachmentItem[];
  createdAt: number;
  agentLabel?: string;
  modelLabel?: string;
  reasoningLabel?: string;
  feedback?: 'up' | 'down' | null;
  error?: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  agentId: AgentId;
  modelId: ModelEngineId;
  reasoningId: ReasoningModeId;
  selectedKbIds: string[];
  selectedDocIds: string[];
  messages: ChatMessage[];
}
