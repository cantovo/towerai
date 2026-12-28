import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Box,
  Check,
  ChevronRight,
  FileText,
  FolderPlus,
  Image as ImageIcon,
  Paperclip,
  Square,
  X,
} from 'lucide-react';
import {
  AGENT_OPTIONS,
  MODEL_ENGINE_OPTIONS,
  REASONING_MODE_OPTIONS,
} from '../data/config';
import type {
  AgentId,
  AttachmentItem,
  KnowledgeBase,
  KnowledgeDocument,
  ModelEngineId,
  ReasoningModeId,
} from '../types/tawa';
import { KnowledgePopover } from './KnowledgePopover';

interface ComposerBoxProps {
  value: string;
  onChange: (val: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
  isStreaming: boolean;
  placement: 'hero' | 'bottom';
  agentId: AgentId;
  onAgentChange: (id: AgentId) => void;
  modelId: ModelEngineId;
  onModelChange: (id: ModelEngineId) => void;
  reasoningId: ReasoningModeId;
  onReasoningChange: (id: ReasoningModeId) => void;
  knowledgeBases: KnowledgeBase[];
  documents: KnowledgeDocument[];
  selectedKbIds: string[];
  selectedDocIds: string[];
  onToggleKb: (kbId: string) => void;
  onToggleDoc: (docId: string) => void;
  onClearKnowledgeSelection: () => void;
  attachments: AttachmentItem[];
  onAddAttachments: (items: AttachmentItem[]) => void;
  onRemoveAttachment: (id: string) => void;
  kbPopoverOpen: boolean;
  onKbPopoverOpenChange: (open: boolean) => void;
  onPreviewDocument: (doc: KnowledgeDocument) => void;
  onOpenExplorerForKb: (kbId?: string) => void;
}

type OpenMenu = 'agent' | 'model' | 'reasoning' | null;

export const ComposerBox: React.FC<ComposerBoxProps> = ({
  value,
  onChange,
  onSubmit,
  onStop,
  isStreaming,
  placement,
  agentId,
  onAgentChange,
  modelId,
  onModelChange,
  reasoningId,
  onReasoningChange,
  knowledgeBases,
  documents,
  selectedKbIds,
  selectedDocIds,
  onToggleKb,
  onToggleDoc,
  onClearKnowledgeSelection,
  attachments,
  onAddAttachments,
  onRemoveAttachment,
  kbPopoverOpen,
  onKbPopoverOpenChange,
  onPreviewDocument,
  onOpenExplorerForKb,
}) => {
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeAgent = AGENT_OPTIONS.find((a) => a.id === agentId) ?? AGENT_OPTIONS[0];
  const activeModel =
    MODEL_ENGINE_OPTIONS.find((m) => m.id === modelId) ?? MODEL_ENGINE_OPTIONS[0];
  const activeReasoning =
    REASONING_MODE_OPTIONS.find((r) => r.id === reasoningId) ?? REASONING_MODE_OPTIONS[0];

  const selectedKbs = knowledgeBases.filter((k) => selectedKbIds.includes(k.id));
  const selectedDocs = documents.filter((d) => selectedDocIds.includes(d.id));
  const totalKbSelection = selectedKbs.length + selectedDocs.length;

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        onKbPopoverOpenChange(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        onKbPopoverOpenChange(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onKbPopoverOpenChange]);

  // Auto-grow textarea height smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const minH = placement === 'hero' ? 68 : 44;
    const maxH = 180;
    el.style.height = `${Math.min(maxH, Math.max(minH, el.scrollHeight))}px`;
  }, [value, placement]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newAttachments: AttachmentItem[] = [];

    for (const file of Array.from(files)) {
      if (file.size > 10 * 1024 * 1024) continue; // 10MB guard
      const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      if (file.type.startsWith('image/') || file.type === 'application/pdf') {
        const base64Data = await readAsBase64(file);
        newAttachments.push({
          id,
          name: file.name,
          mimeType: file.type,
          size: file.size,
          base64Data,
        });
      } else {
        const textContent = await file.text();
        newAttachments.push({
          id,
          name: file.name,
          mimeType: file.type || 'text/plain',
          size: file.size,
          textContent,
        });
      }
    }

    if (newAttachments.length > 0) {
      onAddAttachments(newAttachments);
    }
    e.target.value = '';
  };

  const canSend = (value.trim().length > 0 || attachments.length > 0) && !isStreaming;
  const dropdownPosition = placement === 'hero' ? 'top-full mt-2' : 'bottom-full mb-2';

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="tawa-composer-border relative rounded-[18px] px-4 pt-3.5 pb-3 transition-shadow duration-200">
        {/* Selected Knowledge Base / Attachment summary strip (clean unboxed typographic style) */}
        {(totalKbSelection > 0 || attachments.length > 0) && (
          <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-slate-100 pb-2 text-[12px]">
            {selectedKbs.map((kb) => (
              <span
                key={kb.id}
                className="inline-flex items-center gap-1 font-medium text-[#5B5CE6]"
              >
                <span>知识库：{kb.name}</span>
                <button
                  type="button"
                  onClick={() => onToggleKb(kb.id)}
                  aria-label={`取消选择${kb.name}`}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}

            {selectedDocs.map((doc) => (
              <span
                key={doc.id}
                className="inline-flex items-center gap-1 font-medium text-[#C03D7E]"
              >
                <FileText className="h-3 w-3 shrink-0" />
                <span className="max-w-[200px] truncate">{doc.title}</span>
                <button
                  type="button"
                  onClick={() => onToggleDoc(doc.id)}
                  aria-label={`取消选择${doc.title}`}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}

            {attachments.map((att) => (
              <span
                key={att.id}
                className="inline-flex items-center gap-1 font-medium text-slate-600"
              >
                {att.mimeType.startsWith('image/') ? (
                  <ImageIcon className="h-3 w-3 shrink-0 text-slate-400" />
                ) : (
                  <Paperclip className="h-3 w-3 shrink-0 text-slate-400" />
                )}
                <span className="max-w-[180px] truncate">{att.name}</span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  aria-label={`移除附件${att.name}`}
                  className="text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Main Prompt Textarea */}
        <textarea
          ref={textareaRef}
          rows={placement === 'hero' ? 3 : 2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (canSend) onSubmit();
            }
          }}
          placeholder="输入问题，可在下方选择智能体和知识库"
          className="tawa-scroll block w-full resize-none bg-transparent text-[14.5px] leading-relaxed text-slate-800 placeholder:text-[#A3A8B2] focus:outline-none"
        />

        {/* Bottom Control Toolbar matching screenshot */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
            {/* 1. Agent Selector: 知识问答 > */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(openMenu === 'agent' ? null : 'agent');
                  onKbPopoverOpenChange(false);
                }}
                className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  openMenu === 'agent'
                    ? 'bg-[#F4F5FF] text-[#5B5CE6]'
                    : 'text-[#374151] hover:bg-slate-100'
                }`}
              >
                <Box className="h-[15px] w-[15px] shrink-0 text-[#374151]" strokeWidth={1.7} />
                <span>{activeAgent.label}</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {openMenu === 'agent' && (
                <div
                  className={`absolute left-0 z-30 w-[264px] rounded-xl border border-[#EAECEF] bg-white p-1.5 shadow-[0_12px_30px_rgba(15,23,42,0.1)] ${dropdownPosition}`}
                >
                  {AGENT_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        onAgentChange(option.id);
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                        option.id === agentId
                          ? 'bg-[#F5F6FF] text-[#5B5CE6]'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <div className="text-[13px] font-medium">{option.label}</div>
                        <div className="mt-0.5 text-[11.5px] leading-snug text-slate-400">
                          {option.description}
                        </div>
                      </div>
                      {option.id === agentId && (
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6668ED]" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Model Engine Selector: 塔智万象 > */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(openMenu === 'model' ? null : 'model');
                  onKbPopoverOpenChange(false);
                }}
                className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  openMenu === 'model'
                    ? 'bg-[#F4F5FF] text-[#5B5CE6]'
                    : 'text-[#374151] hover:bg-slate-100'
                }`}
              >
                <span>{activeModel.label}</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {openMenu === 'model' && (
                <div
                  className={`absolute left-0 z-30 w-[260px] rounded-xl border border-[#EAECEF] bg-white p-1.5 shadow-[0_12px_30px_rgba(15,23,42,0.1)] ${dropdownPosition}`}
                >
                  {MODEL_ENGINE_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        onModelChange(option.id);
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                        option.id === modelId
                          ? 'bg-[#F5F6FF] text-[#5B5CE6]'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <div className="text-[13px] font-medium">{option.label}</div>
                        <div className="mt-0.5 text-[11.5px] leading-snug text-slate-400">
                          {option.description}
                        </div>
                      </div>
                      {option.id === modelId && (
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6668ED]" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Reasoning Mode Selector: 智能推理 > */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(openMenu === 'reasoning' ? null : 'reasoning');
                  onKbPopoverOpenChange(false);
                }}
                className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  openMenu === 'reasoning'
                    ? 'bg-[#F4F5FF] text-[#5B5CE6]'
                    : 'text-[#374151] hover:bg-slate-100'
                }`}
              >
                <span>{activeReasoning.label}</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {openMenu === 'reasoning' && (
                <div
                  className={`absolute left-0 z-30 w-[250px] rounded-xl border border-[#EAECEF] bg-white p-1.5 shadow-[0_12px_30px_rgba(15,23,42,0.1)] ${dropdownPosition}`}
                >
                  {REASONING_MODE_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        onReasoningChange(option.id);
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                        option.id === reasoningId
                          ? 'bg-[#F5F6FF] text-[#5B5CE6]'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <div className="text-[13px] font-medium">{option.label}</div>
                        <div className="mt-0.5 text-[11.5px] leading-snug text-slate-400">
                          {option.description}
                        </div>
                      </div>
                      {option.id === reasoningId && (
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6668ED]" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 4. Knowledge Base Selector: 知识库选择 > */}
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onKbPopoverOpenChange(!kbPopoverOpen);
              }}
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                kbPopoverOpen || totalKbSelection > 0
                  ? 'bg-[#F4F5FF] text-[#5B5CE6]'
                  : 'text-[#374151] hover:bg-slate-100'
              }`}
            >
              <FolderPlus className="h-[15px] w-[15px] shrink-0" strokeWidth={1.8} />
              <span>
                知识库选择
                {totalKbSelection > 0 ? ` (${totalKbSelection})` : ''}
              </span>
              <ChevronRight
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  kbPopoverOpen ? 'rotate-90 text-[#6668ED]' : 'text-slate-400'
                }`}
              />
            </button>
          </div>

          {/* Right Action Controls: Attachment + Circular Send */}
          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".txt,.md,.csv,.json,.pdf,image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="上传附件（支持 PDF、图片、TXT、Markdown）"
              aria-label="上传附件"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F6F8] text-slate-600 transition-colors hover:bg-slate-200/80 hover:text-slate-900 cursor-pointer"
            >
              <Paperclip className="h-[16px] w-[16px]" strokeWidth={1.8} />
            </button>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                title="停止生成"
                aria-label="停止生成"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-white transition-transform hover:bg-slate-900 active:scale-95 cursor-pointer"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!canSend}
                onClick={onSubmit}
                title="发送问题"
                aria-label="发送问题"
                className={`flex h-9 w-9 items-center justify-center rounded-full text-white transition-all ${
                  canSend
                    ? 'bg-gradient-to-r from-[#EA4F68] to-[#7463F6] shadow-[0_4px_12px_rgba(116,99,246,0.32)] hover:brightness-105 active:scale-95 cursor-pointer'
                    : 'bg-[#C8CBD2] cursor-not-allowed'
                }`}
              >
                <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.2} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Anchored Knowledge Base Selection Popover */}
      <KnowledgePopover
        isOpen={kbPopoverOpen}
        placement={placement === 'hero' ? 'bottom' : 'top'}
        knowledgeBases={knowledgeBases}
        documents={documents}
        selectedKbIds={selectedKbIds}
        selectedDocIds={selectedDocIds}
        onToggleKb={onToggleKb}
        onToggleDoc={onToggleDoc}
        onClearAll={onClearKnowledgeSelection}
        onPreviewDocument={onPreviewDocument}
        onOpenExplorerForKb={onOpenExplorerForKb}
        onClose={() => onKbPopoverOpenChange(false)}
      />
    </div>
  );
};

function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
