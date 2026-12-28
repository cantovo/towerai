import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, PanelLeftOpen, RotateCcw, Trash2 } from 'lucide-react';
import {
  AGENT_OPTIONS,
  MODEL_ENGINE_OPTIONS,
  QUICK_PROMPTS,
  REASONING_MODE_OPTIONS,
} from './data/config';
import {
  INITIAL_KNOWLEDGE_BASES,
  INITIAL_KNOWLEDGE_DOCUMENTS,
} from './data/knowledgeBases';
import type {
  AgentId,
  AttachmentItem,
  ChatMessage,
  CitationItem,
  Conversation,
  KnowledgeDocument,
  ModelEngineId,
  ReasoningModeId,
} from './types/tawa';
import { Sidebar } from './components/Sidebar';
import { ComposerBox } from './components/ComposerBox';
import { ChatThread } from './components/ChatThread';
import { DocumentDrawer } from './components/DocumentDrawer';

const CONVERSATIONS_STORAGE_KEY = 'tawa_ai_conversations_v1';
const CUSTOM_DOCS_STORAGE_KEY = 'tawa_ai_custom_docs_v1';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadFromStorage<Conversation[]>(CONVERSATIONS_STORAGE_KEY, [])
  );
  const [customDocuments, setCustomDocuments] = useState<KnowledgeDocument[]>(() =>
    loadFromStorage<KnowledgeDocument[]>(CUSTOM_DOCS_STORAGE_KEY, [])
  );

  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [agentId, setAgentId] = useState<AgentId>('qa');
  const [modelId, setModelId] = useState<ModelEngineId>('wanxiang');
  const [reasoningId, setReasoningId] = useState<ReasoningModeId>('smart');
  const [selectedKbIds, setSelectedKbIds] = useState<string[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);

  // Open the Knowledge Base popover initially on the welcome screen to showcase the module matching the reference UI
  const [kbPopoverOpen, setKbPopoverOpen] = useState(true);
  const [isStreaming, setIsStreaming] = useState(false);

  // Right-side Document Preview & Knowledge Base Explorer Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<KnowledgeDocument | null>(null);
  const [drawerKbFilter, setDrawerKbFilter] = useState<string | null>(null);

  // Delete confirmation dialog & undo toast state
  const [deleteDialog, setDeleteDialog] = useState<
    { mode: 'single'; conversation: Conversation } | { mode: 'all' } | null
  >(null);
  const [undoState, setUndoState] = useState<{
    conversations: Conversation[];
    previousActiveId: string | null;
    label: string;
  } | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const allDocuments = useMemo(
    () => [...INITIAL_KNOWLEDGE_DOCUMENTS, ...customDocuments],
    [customDocuments]
  );

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  useEffect(() => {
    try {
      localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // Ignore quota exceeded safely
    }
  }, [conversations]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_DOCS_STORAGE_KEY, JSON.stringify(customDocuments));
    } catch {
      // Ignore quota exceeded safely
    }
  }, [customDocuments]);

  const handleNewChat = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
    setActiveConversationId(null);
    setInputValue('');
    setAttachments([]);
    setKbPopoverOpen(true);
  }, []);

  const handleSelectConversation = useCallback(
    (id: string) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
        setIsStreaming(false);
      }
      const target = conversations.find((c) => c.id === id);
      if (!target) return;
      setActiveConversationId(id);
      setAgentId(target.agentId);
      setModelId(target.modelId);
      setReasoningId(target.reasoningId);
      setSelectedKbIds(target.selectedKbIds);
      setSelectedDocIds(target.selectedDocIds);
      setKbPopoverOpen(false);
    },
    [conversations]
  );

  const triggerUndoToast = useCallback(
    (snapshot: Conversation[], prevActiveId: string | null, label: string) => {
      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
      }
      setUndoState({
        conversations: snapshot,
        previousActiveId: prevActiveId,
        label,
      });
      undoTimerRef.current = window.setTimeout(() => {
        setUndoState(null);
        undoTimerRef.current = null;
      }, 5000);
    },
    []
  );

  const handleUndoDelete = useCallback(() => {
    if (!undoState) return;
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setConversations(undoState.conversations);
    setActiveConversationId(undoState.previousActiveId);
    if (undoState.previousActiveId) {
      setKbPopoverOpen(false);
    }
    setUndoState(null);
  }, [undoState]);

  const handleDeleteConversation = useCallback(
    (id: string) => {
      const target = conversations.find((c) => c.id === id);
      if (!target) return;

      if (activeConversationId === id && abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
        setIsStreaming(false);
      }

      const snapshot = conversations;
      const prevActive = activeConversationId;
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        setActiveConversationId(null);
        setKbPopoverOpen(true);
      }
      triggerUndoToast(snapshot, prevActive, `已删除对话“${target.title}”`);
    },
    [activeConversationId, conversations, triggerUndoToast]
  );

  const handleClearAllConversations = useCallback(() => {
    if (conversations.length === 0) return;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
    const snapshot = conversations;
    const prevActive = activeConversationId;
    setConversations([]);
    setActiveConversationId(null);
    setKbPopoverOpen(true);
    setDeleteDialog(null);
    triggerUndoToast(snapshot, prevActive, `已清空 ${snapshot.length} 条历史对话`);
  }, [conversations, activeConversationId, triggerUndoToast]);

  const handleToggleKb = useCallback((kbId: string) => {
    setSelectedKbIds((prev) =>
      prev.includes(kbId) ? prev.filter((id) => id !== kbId) : [...prev, kbId]
    );
  }, []);

  const handleToggleDoc = useCallback((docId: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  }, []);

  const handleClearKnowledgeSelection = useCallback(() => {
    setSelectedKbIds([]);
    setSelectedDocIds([]);
  }, []);

  const handleStopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const streamAssistantReply = useCallback(
    async (
      convId: string,
      assistantMsgId: string,
      userMessageText: string,
      historyForApi: Array<{ role: 'user' | 'assistant'; content: string }>,
      msgAttachments: AttachmentItem[],
      reqAgentId: AgentId,
      reqModelId: ModelEngineId,
      reqReasoningId: ReasoningModeId,
      reqKbIds: string[],
      reqDocIds: string[]
    ) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsStreaming(true);

      const updateAssistantMsg = (updater: (msg: ChatMessage) => ChatMessage) => {
        setConversations((prev) =>
          prev.map((conv) => {
            if (conv.id !== convId) return conv;
            return {
              ...conv,
              updatedAt: Date.now(),
              messages: conv.messages.map((m) =>
                m.id === assistantMsgId ? updater(m) : m
              ),
            };
          })
        );
      };

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: userMessageText,
            history: historyForApi,
            agentId: reqAgentId,
            modelId: reqModelId,
            reasoningId: reqReasoningId,
            selectedKbIds: reqKbIds,
            selectedDocIds: reqDocIds,
            customDocuments,
            attachments: msgAttachments,
          }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          const errJson = await response.json().catch(() => ({}));
          throw new Error(errJson.error || `请求失败（HTTP ${response.status}）`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const parts = buffer.split('\n\n');
          buffer = parts.pop() ?? '';

          for (const block of parts) {
            const lines = block.split('\n');
            let eventType = 'message';
            let dataStr = '';

            for (const line of lines) {
              if (line.startsWith('event:')) {
                eventType = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataStr += line.slice(5).trim();
              }
            }

            if (!dataStr) continue;
            let payload: Record<string, unknown>;
            try {
              payload = JSON.parse(dataStr);
            } catch {
              continue;
            }

            if (eventType === 'citations' && Array.isArray(payload.citations)) {
              const citations = payload.citations as CitationItem[];
              updateAssistantMsg((m) => ({ ...m, citations }));
            } else if (eventType === 'thought' && typeof payload.text === 'string') {
              const thoughtChunk = payload.text;
              updateAssistantMsg((m) => ({
                ...m,
                thought: (m.thought ?? '') + thoughtChunk,
              }));
            } else if (eventType === 'delta' && typeof payload.text === 'string') {
              const textChunk = payload.text;
              updateAssistantMsg((m) => ({
                ...m,
                content: m.content + textChunk,
              }));
            } else if (eventType === 'error' && typeof payload.message === 'string') {
              const errMsg = payload.message;
              updateAssistantMsg((m) => ({ ...m, error: errMsg }));
            }
          }
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          const msg =
            err instanceof Error ? err.message : '网络连接异常，请稍后重试。';
          updateAssistantMsg((m) => ({ ...m, error: msg }));
        }
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [customDocuments]
  );

  const sendMessage = useCallback(
    async (overridePrompt?: string, overrideKbIds?: string[]) => {
      const text = (overridePrompt ?? inputValue).trim();
      const currentAttachments = overridePrompt ? [] : attachments;

      if (!text && currentAttachments.length === 0) return;
      if (isStreaming) return;

      const effectiveKbIds = overrideKbIds ?? selectedKbIds;
      const effectiveDocIds = selectedDocIds;

      const agentLabel =
        AGENT_OPTIONS.find((a) => a.id === agentId)?.label ?? '知识问答';
      const modelLabel =
        MODEL_ENGINE_OPTIONS.find((m) => m.id === modelId)?.label ?? '塔智万象';
      const reasoningLabel =
        REASONING_MODE_OPTIONS.find((r) => r.id === reasoningId)?.label ?? '智能推理';

      const now = Date.now();
      const userMsg: ChatMessage = {
        id: `msg-u-${now}`,
        role: 'user',
        content: text,
        attachments: currentAttachments.length > 0 ? currentAttachments : undefined,
        createdAt: now,
      };
      const assistantMsg: ChatMessage = {
        id: `msg-a-${now + 1}`,
        role: 'assistant',
        content: '',
        createdAt: now + 1,
        agentLabel,
        modelLabel,
        reasoningLabel,
      };

      let targetConvId = activeConversationId;
      let historyForApi: Array<{ role: 'user' | 'assistant'; content: string }> = [];

      if (!targetConvId) {
        targetConvId = `conv-${now}`;
        const title =
          text.slice(0, 22) ||
          currentAttachments[0]?.name.slice(0, 22) ||
          '新对话';
        const newConv: Conversation = {
          id: targetConvId,
          title,
          createdAt: now,
          updatedAt: now,
          agentId,
          modelId,
          reasoningId,
          selectedKbIds: effectiveKbIds,
          selectedDocIds: effectiveDocIds,
          messages: [userMsg, assistantMsg],
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(targetConvId);
      } else {
        const existing = conversations.find((c) => c.id === targetConvId);
        if (existing) {
          historyForApi = existing.messages
            .filter((m) => m.content && !m.error)
            .map((m) => ({ role: m.role, content: m.content }));
        }
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === targetConvId
              ? {
                  ...conv,
                  updatedAt: now,
                  agentId,
                  modelId,
                  reasoningId,
                  selectedKbIds: effectiveKbIds,
                  selectedDocIds: effectiveDocIds,
                  messages: [...conv.messages, userMsg, assistantMsg],
                }
              : conv
          )
        );
      }

      if (!overridePrompt) {
        setInputValue('');
        setAttachments([]);
      }
      setKbPopoverOpen(false);

      await streamAssistantReply(
        targetConvId,
        assistantMsg.id,
        text,
        historyForApi,
        currentAttachments,
        agentId,
        modelId,
        reasoningId,
        effectiveKbIds,
        effectiveDocIds
      );
    },
    [
      inputValue,
      attachments,
      isStreaming,
      selectedKbIds,
      selectedDocIds,
      agentId,
      modelId,
      reasoningId,
      activeConversationId,
      conversations,
      streamAssistantReply,
    ]
  );

  const handleRegenerate = useCallback(
    async (assistantMessageId: string) => {
      if (!activeConversation || isStreaming) return;
      const idx = activeConversation.messages.findIndex(
        (m) => m.id === assistantMessageId
      );
      if (idx <= 0) return;

      const precedingUserMsg = activeConversation.messages[idx - 1];
      if (!precedingUserMsg || precedingUserMsg.role !== 'user') return;

      const historyForApi = activeConversation.messages
        .slice(0, idx - 1)
        .filter((m) => m.content && !m.error)
        .map((m) => ({ role: m.role, content: m.content }));

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === activeConversation.id
            ? {
                ...conv,
                messages: conv.messages.map((m) =>
                  m.id === assistantMessageId
                    ? { ...m, content: '', thought: '', error: undefined }
                    : m
                ),
              }
            : conv
        )
      );

      await streamAssistantReply(
        activeConversation.id,
        assistantMessageId,
        precedingUserMsg.content,
        historyForApi,
        precedingUserMsg.attachments ?? [],
        agentId,
        modelId,
        reasoningId,
        selectedKbIds,
        selectedDocIds
      );
    },
    [
      activeConversation,
      isStreaming,
      streamAssistantReply,
      agentId,
      modelId,
      reasoningId,
      selectedKbIds,
      selectedDocIds,
    ]
  );

  const handleFeedback = useCallback(
    (messageId: string, feedback: 'up' | 'down') => {
      if (!activeConversationId) return;
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === activeConversationId
            ? {
                ...conv,
                messages: conv.messages.map((m) =>
                  m.id === messageId
                    ? { ...m, feedback: m.feedback === feedback ? null : feedback }
                    : m
                ),
              }
            : conv
        )
      );
    },
    [activeConversationId]
  );

  const handlePreviewDocument = useCallback((doc: KnowledgeDocument) => {
    setPreviewDoc(doc);
    setDrawerOpen(true);
  }, []);

  const handleCitationClick = useCallback(
    (citation: CitationItem) => {
      const found = allDocuments.find((d) => d.id === citation.docId);
      if (found) {
        setPreviewDoc(found);
        setDrawerOpen(true);
      }
    },
    [allDocuments]
  );

  const handleAskAboutDocument = useCallback((doc: KnowledgeDocument) => {
    setSelectedDocIds((prev) => (prev.includes(doc.id) ? prev : [...prev, doc.id]));
    setInputValue(`请解读《${doc.title}》（${doc.docCode}）的核心条款与执行要点。`);
    setDrawerOpen(false);
    setKbPopoverOpen(false);
  }, []);

  const handleAskAboutConcept = useCallback(
    (concept: {
      label: string;
      kbId?: string;
      docIds: string[];
      description: string;
    }) => {
      if (concept.kbId) {
        setSelectedKbIds((prev) =>
          prev.includes(concept.kbId!) ? prev : [...prev, concept.kbId!]
        );
      }
      if (concept.docIds.length > 0) {
        setSelectedDocIds((prev) =>
          Array.from(new Set([...prev, ...concept.docIds]))
        );
      }
      setInputValue(
        `请结合铁塔知识库，详细梳理“${concept.label}”相关的核心制度要求、执行流程及跨部门协作要点。`
      );
      setDrawerOpen(false);
      setKbPopoverOpen(false);
    },
    []
  );

  const handleAddCustomDocument = useCallback((doc: KnowledgeDocument) => {
    setCustomDocuments((prev) => [doc, ...prev]);
  }, []);

  const handleDeleteCustomDocument = useCallback((docId: string) => {
    setCustomDocuments((prev) => prev.filter((d) => d.id !== docId));
    setSelectedDocIds((prev) => prev.filter((id) => id !== docId));
  }, []);

  const activeScopeSummary = useMemo(() => {
    const kbNames = INITIAL_KNOWLEDGE_BASES.filter((kb) =>
      selectedKbIds.includes(kb.id)
    ).map((kb) => kb.name);
    if (selectedDocIds.length > 0 && kbNames.length > 0) {
      return `${kbNames.join('、')} · ${selectedDocIds.length} 份指定文件`;
    }
    if (selectedDocIds.length > 0) {
      return `已指定 ${selectedDocIds.length} 份知识库文件`;
    }
    if (kbNames.length > 0) {
      return `检索范围：${kbNames.join('、')}`;
    }
    return '检索范围：铁塔全量内部知识库';
  }, [selectedKbIds, selectedDocIds]);

  const isWelcomeView = !activeConversation;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white text-slate-900">
      {/* Left Navigation Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((v) => !v)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onRequestClearAll={() => setDeleteDialog({ mode: 'all' })}
        onOpenKnowledgeExplorer={() => {
          setPreviewDoc(null);
          setDrawerKbFilter(null);
          setDrawerOpen(true);
        }}
        totalDocCount={allDocuments.length}
      />

      {/* Main Content Workspace */}
      <main className="relative flex min-w-0 flex-1 flex-col bg-white">
        {/* Top bar when sidebar is collapsed OR in active chat mode */}
        {(!sidebarOpen || !isWelcomeView) && (
          <header className="flex h-[56px] shrink-0 items-center justify-between gap-4 border-b border-[#F1F2F6] px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  title="展开侧边栏"
                  aria-label="展开侧边栏"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  <PanelLeftOpen className="h-[18px] w-[18px]" strokeWidth={1.8} />
                </button>
              )}

              {activeConversation ? (
                <div className="flex min-w-0 items-center gap-2 text-[14px]">
                  <h1 className="truncate font-semibold text-slate-900">
                    {activeConversation.title}
                  </h1>
                  <span className="hidden text-slate-300 md:inline" aria-hidden="true">
                    ·
                  </span>
                  <span className="hidden truncate text-[12.5px] text-slate-400 md:inline">
                    {activeScopeSummary}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <img
                    src="/assets/tawa-avatar.png"
                    alt="塔娃AI"
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 object-contain"
                  />
                  <span className="tawa-brand-gradient-text text-[17px] font-bold">
                    塔娃AI
                  </span>
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {activeConversation && (
                <button
                  type="button"
                  onClick={() =>
                    setDeleteDialog({
                      mode: 'single',
                      conversation: activeConversation,
                    })
                  }
                  title="删除当前对话"
                  aria-label="删除当前对话"
                  className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                  <span className="hidden sm:inline">删除对话</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setPreviewDoc(null);
                  setDrawerKbFilter(null);
                  setDrawerOpen(true);
                }}
                className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4 text-[#6668ED]" strokeWidth={1.8} />
                <span>知识库空间</span>
              </button>
            </div>
          </header>
        )}

        {/* Welcome / Hero Landing Workspace matching screenshot */}
        {isWelcomeView ? (
          <div className="tawa-scroll flex-1 overflow-y-auto px-4 sm:px-8">
            <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col items-center pt-[6vh] pb-[340px] sm:pt-[9vh]">
              {/* Mascot + Greeting Lockup sitting directly atop the gradient composer */}
              <div className="flex w-full flex-col items-center gap-4 sm:flex-row sm:items-end sm:gap-8 sm:pl-6">
                <img
                  src="/assets/tawa-mascot.png"
                  alt="塔娃AI 吉祥物"
                  referrerPolicy="no-referrer"
                  className="-mb-[1px] h-[168px] w-auto shrink-0 select-none object-contain sm:h-[208px]"
                />
                <div className="pb-4 text-center sm:pb-7 sm:text-left">
                  <h1 className="tawa-brand-gradient-text text-[28px] font-semibold tracking-tight sm:text-[34px]">
                    您好，欢迎使用塔娃AI
                  </h1>
                  <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#4B5563] sm:text-[14.5px]">
                    基于铁塔知识库，语义检索与大模型能力，高效合规知识获取，精准解答业务各领域问题。
                  </p>
                </div>
              </div>

              {/* Gradient-Bordered Prompt Composer + Anchored Knowledge Base Popover */}
              <div className="w-full">
                <ComposerBox
                  value={inputValue}
                  onChange={setInputValue}
                  onSubmit={() => sendMessage()}
                  onStop={handleStopStreaming}
                  isStreaming={isStreaming}
                  placement="hero"
                  agentId={agentId}
                  onAgentChange={setAgentId}
                  modelId={modelId}
                  onModelChange={setModelId}
                  reasoningId={reasoningId}
                  onReasoningChange={setReasoningId}
                  knowledgeBases={INITIAL_KNOWLEDGE_BASES}
                  documents={allDocuments}
                  selectedKbIds={selectedKbIds}
                  selectedDocIds={selectedDocIds}
                  onToggleKb={handleToggleKb}
                  onToggleDoc={handleToggleDoc}
                  onClearKnowledgeSelection={handleClearKnowledgeSelection}
                  attachments={attachments}
                  onAddAttachments={(items) =>
                    setAttachments((prev) => [...prev, ...items])
                  }
                  onRemoveAttachment={(id) =>
                    setAttachments((prev) => prev.filter((a) => a.id !== id))
                  }
                  kbPopoverOpen={kbPopoverOpen}
                  onKbPopoverOpenChange={setKbPopoverOpen}
                  onPreviewDocument={handlePreviewDocument}
                  onOpenExplorerForKb={(kbId) => {
                    setPreviewDoc(null);
                    setDrawerKbFilter(kbId ?? null);
                    setDrawerOpen(true);
                    setKbPopoverOpen(false);
                  }}
                />
              </div>

              {/* Contextual business prompt starters shown cleanly when popover is closed */}
              {!kbPopoverOpen && (
                <div className="mt-6 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {QUICK_PROMPTS.map((item) => (
                    <button
                      key={item.kbId}
                      type="button"
                      onClick={() => {
                        setSelectedKbIds([item.kbId]);
                        sendMessage(item.prompt, [item.kbId]);
                      }}
                      className="group rounded-xl border border-[#ECEEF2] bg-white px-4 py-3 text-left transition-colors hover:border-[#6668ED]/45 hover:bg-[#FAFBFD] cursor-pointer"
                    >
                      <div className="text-[12px] font-medium text-[#6668ED]">
                        {item.label}
                      </div>
                      <div className="mt-1 text-[13px] leading-snug text-slate-700 group-hover:text-slate-900">
                        {item.prompt}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Active Conversation Workspace */
          <>
            <div className="tawa-scroll flex-1 overflow-y-auto">
              <ChatThread
                messages={activeConversation.messages}
                isStreaming={isStreaming}
                onCitationClick={handleCitationClick}
                onRegenerate={handleRegenerate}
                onFeedback={handleFeedback}
              />
            </div>

            <div className="shrink-0 bg-gradient-to-t from-white via-white to-white/80 px-4 pt-2 pb-4 sm:px-6">
              <div className="mx-auto w-full max-w-[820px]">
                <ComposerBox
                  value={inputValue}
                  onChange={setInputValue}
                  onSubmit={() => sendMessage()}
                  onStop={handleStopStreaming}
                  isStreaming={isStreaming}
                  placement="bottom"
                  agentId={agentId}
                  onAgentChange={setAgentId}
                  modelId={modelId}
                  onModelChange={setModelId}
                  reasoningId={reasoningId}
                  onReasoningChange={setReasoningId}
                  knowledgeBases={INITIAL_KNOWLEDGE_BASES}
                  documents={allDocuments}
                  selectedKbIds={selectedKbIds}
                  selectedDocIds={selectedDocIds}
                  onToggleKb={handleToggleKb}
                  onToggleDoc={handleToggleDoc}
                  onClearKnowledgeSelection={handleClearKnowledgeSelection}
                  attachments={attachments}
                  onAddAttachments={(items) =>
                    setAttachments((prev) => [...prev, ...items])
                  }
                  onRemoveAttachment={(id) =>
                    setAttachments((prev) => prev.filter((a) => a.id !== id))
                  }
                  kbPopoverOpen={kbPopoverOpen}
                  onKbPopoverOpenChange={setKbPopoverOpen}
                  onPreviewDocument={handlePreviewDocument}
                  onOpenExplorerForKb={(kbId) => {
                    setPreviewDoc(null);
                    setDrawerKbFilter(kbId ?? null);
                    setDrawerOpen(true);
                    setKbPopoverOpen(false);
                  }}
                />
              </div>
            </div>
          </>
        )}
      </main>

      {/* Knowledge Base Explorer & Document Preview Drawer */}
      <DocumentDrawer
        isOpen={drawerOpen}
        previewDoc={previewDoc}
        initialKbFilter={drawerKbFilter}
        knowledgeBases={INITIAL_KNOWLEDGE_BASES}
        documents={allDocuments}
        onClose={() => setDrawerOpen(false)}
        onSelectPreviewDoc={setPreviewDoc}
        onAskAboutDocument={handleAskAboutDocument}
        onAskAboutConcept={handleAskAboutConcept}
        onAddCustomDocument={handleAddCustomDocument}
        onDeleteCustomDocument={handleDeleteCustomDocument}
      />

      {/* Delete Confirmation Dialog */}
      {deleteDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="确认删除对话"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 px-4 backdrop-blur-[1px]"
          onClick={() => setDeleteDialog(null)}
        >
          <div
            className="w-full max-w-[380px] rounded-2xl border border-[#EAECEF] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-[16px] font-semibold text-slate-900">
              {deleteDialog.mode === 'all' ? '清空全部历史对话？' : '删除当前对话？'}
            </h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">
              {deleteDialog.mode === 'all'
                ? `将移除全部 ${conversations.length} 条对话记录，删除后可在 5 秒内撤销。`
                : `将移除对话“${deleteDialog.conversation.title}”，删除后可在 5 秒内撤销。`}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteDialog(null)}
                className="rounded-xl px-4 py-2 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  if (deleteDialog.mode === 'all') {
                    handleClearAllConversations();
                  } else {
                    const targetId = deleteDialog.conversation.id;
                    setDeleteDialog(null);
                    handleDeleteConversation(targetId);
                  }
                }}
                className="rounded-xl bg-rose-500 px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-rose-600 cursor-pointer"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Undo Delete Toast */}
      {undoState && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-[13px] text-white shadow-lg"
        >
          <span className="max-w-[260px] truncate">{undoState.label}</span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="flex shrink-0 items-center gap-1 font-medium text-[#A5B4FC] transition-colors hover:text-white cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>撤销</span>
          </button>
        </div>
      )}
    </div>
  );
}
