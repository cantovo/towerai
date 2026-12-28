import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  BookMarked,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileText,
  Image as ImageIcon,
  Paperclip,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import type { ChatMessage, CitationItem } from '../types/tawa';

interface ChatThreadProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  onCitationClick: (citation: CitationItem) => void;
  onRegenerate: (assistantMessageId: string) => void;
  onFeedback: (messageId: string, feedback: 'up' | 'down') => void;
}

export const ChatThread: React.FC<ChatThreadProps> = ({
  messages,
  isStreaming,
  onCitationClick,
  onRegenerate,
  onFeedback,
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isStreaming]);

  return (
    <div className="mx-auto w-full max-w-[820px] space-y-7 px-4 py-6 sm:px-6">
      {messages.map((msg, idx) => {
        const isLast = idx === messages.length - 1;
        if (msg.role === 'user') {
          return <UserBubble key={msg.id} message={msg} />;
        }
        return (
          <AssistantBubble
            key={msg.id}
            message={msg}
            isStreaming={isStreaming && isLast}
            onCitationClick={onCitationClick}
            onRegenerate={() => onRegenerate(msg.id)}
            onFeedback={(fb) => onFeedback(msg.id, fb)}
          />
        );
      })}
      <div ref={bottomRef} className="h-2" />
    </div>
  );
};

const UserBubble: React.FC<{ message: ChatMessage }> = ({ message }) => {
  return (
    <div className="flex justify-end">
      <div className="max-w-[82%] space-y-2">
        {message.attachments && message.attachments.length > 0 && (
          <div className="flex flex-wrap justify-end gap-2 text-[12px] text-slate-500">
            {message.attachments.map((att) => (
              <span
                key={att.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-slate-700"
              >
                {att.mimeType.startsWith('image/') ? (
                  <ImageIcon className="h-3.5 w-3.5 text-[#6668ED]" />
                ) : (
                  <Paperclip className="h-3.5 w-3.5 text-[#6668ED]" />
                )}
                <span className="max-w-[200px] truncate">{att.name}</span>
              </span>
            ))}
          </div>
        )}
        {message.content && (
          <div className="rounded-2xl rounded-tr-sm bg-[#F4F5FA] px-4 py-3 text-[14.5px] leading-relaxed text-slate-900 whitespace-pre-wrap">
            {message.content}
          </div>
        )}
      </div>
    </div>
  );
};

interface AssistantBubbleProps {
  message: ChatMessage;
  isStreaming: boolean;
  onCitationClick: (citation: CitationItem) => void;
  onRegenerate: () => void;
  onFeedback: (fb: 'up' | 'down') => void;
}

const AssistantBubble: React.FC<AssistantBubbleProps> = ({
  message,
  isStreaming,
  onCitationClick,
  onRegenerate,
  onFeedback,
}) => {
  const [thoughtExpanded, setThoughtExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API fallback ignored safely
    }
  };

  return (
    <div className="flex items-start gap-3.5">
      <img
        src="/assets/tawa-avatar.png"
        alt="塔娃AI"
        referrerPolicy="no-referrer"
        className="mt-0.5 h-8 w-8 shrink-0 object-contain"
      />

      <div className="min-w-0 flex-1 space-y-3">
        {/* Clean unboxed metadata header */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-slate-400">
          <span className="font-semibold text-slate-800">塔娃AI</span>
          {message.agentLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span>{message.agentLabel}</span>
            </>
          )}
          {message.modelLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span>{message.modelLabel}</span>
            </>
          )}
          {message.reasoningLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span>{message.reasoningLabel}</span>
            </>
          )}
        </div>

        {/* Collapsible Reasoning Trace when present */}
        {message.thought && (
          <div className="rounded-xl border border-[#ECEEF4] bg-[#FAFBFD] px-3.5 py-2.5">
            <button
              type="button"
              onClick={() => setThoughtExpanded((v) => !v)}
              className="flex w-full items-center justify-between text-left text-[12.5px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <span>推理思考过程</span>
              {thoughtExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
            {thoughtExpanded && (
              <div className="mt-2 whitespace-pre-wrap border-t border-slate-100 pt-2 text-[12.5px] leading-relaxed text-slate-500">
                {message.thought}
              </div>
            )}
          </div>
        )}

        {/* Error notice */}
        {message.error ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 text-[13.5px] text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="leading-relaxed">{message.error}</div>
          </div>
        ) : (
          <div className="tawa-markdown">
            {message.content ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            ) : isStreaming ? (
              <div className="flex items-center gap-2 py-1 text-[13.5px] text-slate-400">
                <span>正在检索铁塔知识库并组织回答…</span>
              </div>
            ) : null}
          </div>
        )}

        {/* Retrieved Knowledge Base Citations */}
        {message.citations && message.citations.length > 0 && (
          <div className="border-t border-[#F1F2F6] pt-3">
            <div className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-slate-500">
              <BookMarked className="h-3.5 w-3.5 text-[#6668ED]" />
              <span>参考知识库依据（点击查阅原文条款）</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {message.citations.map((cite, index) => (
                <button
                  key={`${cite.docId}-${index}`}
                  type="button"
                  onClick={() => onCitationClick(cite)}
                  className="group flex items-start gap-2.5 rounded-xl border border-[#ECEEF2] bg-white px-3 py-2.5 text-left transition-colors hover:border-[#6668ED]/45 hover:bg-[#FAFBFD] cursor-pointer"
                >
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#6668ED]" strokeWidth={1.8} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-medium text-slate-800 group-hover:text-[#5254D8]">
                      {cite.title}
                    </div>
                    <div className="mt-0.5 truncate text-[11.5px] text-slate-400 tabular-nums">
                      {cite.kbName} · {cite.docCode}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Action controls once complete */}
        {!isStreaming && (message.content || message.error) && (
          <div className="flex items-center gap-1 pt-0.5 text-slate-400">
            {message.content && (
              <button
                type="button"
                onClick={handleCopy}
                title="复制回答"
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-600">已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>复制</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onRegenerate}
              title="重新生成"
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>重试</span>
            </button>

            <button
              type="button"
              onClick={() => onFeedback('up')}
              title="回答有帮助"
              aria-label="回答有帮助"
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                message.feedback === 'up'
                  ? 'bg-[#EEF0FF] text-[#6668ED]'
                  : 'hover:bg-slate-100 hover:text-slate-700'
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onFeedback('down')}
              title="需要改进"
              aria-label="需要改进"
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                message.feedback === 'down'
                  ? 'bg-rose-50 text-rose-500'
                  : 'hover:bg-slate-100 hover:text-slate-700'
              }`}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
