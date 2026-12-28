import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  MessageSquare,
  MessageSquarePlus,
  PanelLeftClose,
  Trash2,
  X,
} from 'lucide-react';
import type { Conversation } from '../types/tawa';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onRequestClearAll: () => void;
  onOpenKnowledgeExplorer: () => void;
  totalDocCount: number;
}

function isSameDay(ts: number, now: Date): boolean {
  const d = new Date(ts);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggle,
  conversations,
  activeConversationId,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onRequestClearAll,
  onOpenKnowledgeExplorer,
  totalDocCount,
}) => {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const now = new Date();
  const todayChats = conversations.filter((c) => isSameDay(c.updatedAt, now));
  const earlierChats = conversations.filter((c) => !isSameDay(c.updatedAt, now));

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/20 backdrop-blur-[1px] lg:hidden"
          onClick={onToggle}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-full w-[260px] shrink-0 flex-col border-r border-[#EBECEF] bg-[#F9F9F9] transition-transform duration-200 ease-out lg:static ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:hidden'
        }`}
      >
        {/* Top brand bar matching screenshot */}
        <div className="flex h-[56px] items-center justify-between px-4">
          <button
            type="button"
            onClick={onNewChat}
            className="flex items-center gap-2 rounded-lg py-1 pr-2 text-left transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6668ED]/40"
          >
            <img
              src="/assets/tawa-avatar.png"
              alt="塔娃AI 徽标"
              referrerPolicy="no-referrer"
              className="h-7 w-7 shrink-0 object-contain"
            />
            <span className="tawa-brand-gradient-text text-[19px] font-bold tracking-tight whitespace-nowrap">
              塔娃AI
            </span>
          </button>

          <button
            type="button"
            onClick={onToggle}
            title="收起侧边栏"
            aria-label="收起侧边栏"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6668ED]/40"
          >
            <PanelLeftClose className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </button>
        </div>

        {/* New Chat gradient pill button */}
        <div className="px-3.5 pt-2 pb-4">
          <button
            type="button"
            onClick={onNewChat}
            className="tawa-new-chat-border flex h-[40px] w-full items-center justify-center gap-2 rounded-full px-4 text-[14px] font-medium text-[#E54D5C] transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6668ED]/40 cursor-pointer whitespace-nowrap"
          >
            <MessageSquarePlus className="h-[16px] w-[16px] shrink-0" strokeWidth={2} />
            <span>新建对话</span>
          </button>
        </div>

        {/* Conversation history list */}
        <div className="tawa-scroll flex-1 overflow-y-auto px-2.5 pb-4">
          {conversations.length === 0 ? (
            <div className="px-3 py-6 text-center text-[12.5px] leading-relaxed text-slate-400">
              暂无历史对话记录
              <br />
              选择知识库即可发起提问
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2.5">
                <span className="text-[11.5px] font-medium text-slate-400 tabular-nums">
                  对话列表 ({conversations.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingId(null);
                    onRequestClearAll();
                  }}
                  className="text-[11.5px] text-slate-400 transition-colors hover:text-rose-500 cursor-pointer whitespace-nowrap"
                >
                  清空全部
                </button>
              </div>

              {todayChats.length > 0 && (
                <div>
                  <div className="px-2.5 pb-1.5 text-[11.5px] font-medium text-slate-400">
                    今天
                  </div>
                  <div className="space-y-0.5">
                    {todayChats.map((conv) => (
                      <ConversationRow
                        key={conv.id}
                        conversation={conv}
                        isActive={conv.id === activeConversationId}
                        isConfirming={confirmingId === conv.id}
                        onRequestConfirm={() => setConfirmingId(conv.id)}
                        onCancelConfirm={() => setConfirmingId(null)}
                        onSelect={() => {
                          setConfirmingId(null);
                          onSelectConversation(conv.id);
                        }}
                        onConfirmDelete={() => {
                          setConfirmingId(null);
                          onDeleteConversation(conv.id);
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {earlierChats.length > 0 && (
                <div>
                  <div className="px-2.5 pb-1.5 text-[11.5px] font-medium text-slate-400">
                    历史记录
                  </div>
                  <div className="space-y-0.5">
                    {earlierChats.map((conv) => (
                      <ConversationRow
                        key={conv.id}
                        conversation={conv}
                        isActive={conv.id === activeConversationId}
                        isConfirming={confirmingId === conv.id}
                        onRequestConfirm={() => setConfirmingId(conv.id)}
                        onCancelConfirm={() => setConfirmingId(null)}
                        onSelect={() => {
                          setConfirmingId(null);
                          onSelectConversation(conv.id);
                        }}
                        onConfirmDelete={() => {
                          setConfirmingId(null);
                          onDeleteConversation(conv.id);
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Knowledge Base Explorer shortcut */}
        <div className="border-t border-[#EBECEF] p-3">
          <button
            type="button"
            onClick={onOpenKnowledgeExplorer}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-slate-700 transition-colors hover:bg-white hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6668ED]/40 cursor-pointer"
          >
            <span className="flex items-center gap-2.5 truncate">
              <BookOpen className="h-4 w-4 shrink-0 text-[#6668ED]" strokeWidth={1.9} />
              <span className="truncate">铁塔知识库空间</span>
            </span>
            <span className="shrink-0 font-mono text-[12px] text-slate-400 tabular-nums">
              {totalDocCount} 篇
            </span>
          </button>
        </div>
      </aside>
    </>
  );
};

interface ConversationRowProps {
  conversation: Conversation;
  isActive: boolean;
  isConfirming: boolean;
  onRequestConfirm: () => void;
  onCancelConfirm: () => void;
  onSelect: () => void;
  onConfirmDelete: () => void;
}

const ConversationRow: React.FC<ConversationRowProps> = ({
  conversation,
  isActive,
  isConfirming,
  onRequestConfirm,
  onCancelConfirm,
  onSelect,
  onConfirmDelete,
}) => {
  return (
    <div
      className={`group relative flex items-center rounded-xl transition-colors ${
        isConfirming
          ? 'bg-rose-50/90 text-rose-900'
          : isActive
          ? 'bg-white text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.06)]'
          : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900'
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left text-[13px] cursor-pointer focus-visible:outline-none"
      >
        <MessageSquare
          className={`h-3.5 w-3.5 shrink-0 ${
            isConfirming
              ? 'text-rose-500'
              : isActive
              ? 'text-[#6668ED]'
              : 'text-slate-400'
          }`}
          strokeWidth={1.8}
        />
        <span className="truncate font-normal">
          {isConfirming ? '确认删除此对话？' : conversation.title}
        </span>
      </button>

      {isConfirming ? (
        <div className="mr-1.5 flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onConfirmDelete();
            }}
            title="确认删除"
            aria-label="确认删除对话"
            className="flex h-6 w-6 items-center justify-center rounded-md bg-rose-500 text-white transition-colors hover:bg-rose-600 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCancelConfirm();
            }}
            title="取消"
            aria-label="取消删除"
            className="flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-white hover:text-slate-800 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRequestConfirm();
          }}
          title="删除对话"
          aria-label="删除对话"
          className={`mr-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition-opacity hover:bg-rose-50 hover:text-rose-500 focus-visible:opacity-100 cursor-pointer ${
            isActive ? 'opacity-70 hover:opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};

