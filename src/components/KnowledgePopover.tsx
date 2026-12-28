import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Eye,
  FileText,
  FolderOpen,
  Plus,
  Search,
  X,
} from 'lucide-react';
import type { KnowledgeBase, KnowledgeDocument } from '../types/tawa';

interface KnowledgePopoverProps {
  isOpen: boolean;
  placement: 'bottom' | 'top';
  knowledgeBases: KnowledgeBase[];
  documents: KnowledgeDocument[];
  selectedKbIds: string[];
  selectedDocIds: string[];
  onToggleKb: (kbId: string) => void;
  onToggleDoc: (docId: string) => void;
  onClearAll: () => void;
  onPreviewDocument: (doc: KnowledgeDocument) => void;
  onOpenExplorerForKb: (kbId?: string) => void;
  onClose: () => void;
}

export const KnowledgePopover: React.FC<KnowledgePopoverProps> = ({
  isOpen,
  placement,
  knowledgeBases,
  documents,
  selectedKbIds,
  selectedDocIds,
  onToggleKb,
  onToggleDoc,
  onClearAll,
  onPreviewDocument,
  onOpenExplorerForKb,
}) => {
  const [activeTab, setActiveTab] = useState<'kb' | 'file'>('kb');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKbId, setFilterKbId] = useState<string | null>(null);

  const docCountByKb = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const doc of documents) {
      counts[doc.kbId] = (counts[doc.kbId] ?? 0) + 1;
    }
    return counts;
  }, [documents]);

  const filteredKbs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return knowledgeBases;
    return knowledgeBases.filter((kb) => {
      if (kb.name.toLowerCase().includes(q) || kb.space.toLowerCase().includes(q)) {
        return true;
      }
      return documents.some(
        (doc) =>
          doc.kbId === kb.id &&
          (doc.title.toLowerCase().includes(q) ||
            doc.tags.some((t) => t.toLowerCase().includes(q)))
      );
    });
  }, [knowledgeBases, documents, searchQuery]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (filterKbId && doc.kbId !== filterKbId) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.kbName.toLowerCase().includes(q) ||
        doc.docCode.toLowerCase().includes(q) ||
        doc.summary.toLowerCase().includes(q) ||
        doc.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [documents, filterKbId, searchQuery]);

  if (!isOpen) return null;

  const totalSelected = selectedKbIds.length + selectedDocIds.length;
  const activeFilterKb = knowledgeBases.find((k) => k.id === filterKbId);

  return (
    <div
      role="dialog"
      aria-label="知识库选择"
      className={`absolute left-1/2 z-30 w-[348px] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-[#EAECEF] bg-white shadow-[0_14px_38px_-6px_rgba(15,23,42,0.12)] sm:left-[260px] sm:translate-x-0 ${
        placement === 'bottom' ? 'top-full mt-3' : 'bottom-full mb-3'
      }`}
    >
      {/* Speech-bubble pointer caret matching screenshot */}
      <div
        aria-hidden="true"
        className={`absolute left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-[#EAECEF] bg-white sm:left-14 sm:translate-x-0 ${
          placement === 'bottom'
            ? '-top-[6.5px] border-t border-l'
            : '-bottom-[6.5px] border-r border-b'
        }`}
      />

      <div className="relative p-3.5">
        {/* Header row */}
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-[13.5px] font-medium text-[#6B7280]">知识库选择</span>
          <div className="flex items-center gap-2.5">
            {totalSelected > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="text-[12px] text-slate-400 transition-colors hover:text-rose-500 cursor-pointer"
              >
                清空已选 ({totalSelected})
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenExplorerForKb()}
              title="管理与上传知识库文档"
              className="flex items-center gap-1 text-[12px] font-medium text-[#6668ED] transition-colors hover:text-[#4F46E5] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>上传文档</span>
            </button>
          </div>
        </div>

        {/* Search bar matching screenshot */}
        <div className="relative mb-2.5">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            strokeWidth={1.8}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索知识库或文件"
            className="h-[34px] w-full rounded-lg bg-[#F2F3F5] pr-8 pl-8.5 text-[13px] text-slate-800 placeholder:text-[#9CA3AF] focus:bg-[#EEF0F4] focus:outline-none focus:ring-2 focus:ring-[#6668ED]/25"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="清除搜索"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Segmented tabs: 知识库 | 文件 matching exact purple-blue fill */}
        <div className="mb-2 grid grid-cols-2 rounded-xl border border-[#DCE0F4] bg-[#F6F7FC] p-[3px]">
          <button
            type="button"
            onClick={() => {
              setActiveTab('kb');
              setFilterKbId(null);
            }}
            className={`h-[30px] rounded-[9px] text-[13px] font-medium transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'kb'
                ? 'bg-[#6668ED] text-white shadow-[0_1px_4px_rgba(102,104,237,0.35)]'
                : 'text-[#4B5563] hover:text-slate-900'
            }`}
          >
            知识库
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('file')}
            className={`h-[30px] rounded-[9px] text-[13px] font-medium transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'file'
                ? 'bg-[#6668ED] text-white shadow-[0_1px_4px_rgba(102,104,237,0.35)]'
                : 'text-[#4B5563] hover:text-slate-900'
            }`}
          >
            文件
          </button>
        </div>

        {/* Active department filter breadcrumb in file tab */}
        {activeTab === 'file' && activeFilterKb && (
          <div className="mb-2 flex items-center justify-between border-b border-[#F1F2F6] pb-1.5 text-[12px] text-slate-500">
            <span>
              当前筛选：<strong className="font-medium text-slate-800">{activeFilterKb.name}</strong>
            </span>
            <button
              type="button"
              onClick={() => setFilterKbId(null)}
              className="text-[#6668ED] hover:underline cursor-pointer"
            >
              查看全部文件
            </button>
          </div>
        )}

        {/* Scrollable body */}
        <div className="tawa-scroll max-h-[268px] overflow-y-auto pr-0.5">
          {activeTab === 'kb' ? (
            filteredKbs.length === 0 ? (
              <div className="py-8 text-center text-[13px] text-slate-400">
                未找到匹配的知识库
              </div>
            ) : (
              <div className="divide-y divide-[#F1F2F6]">
                {filteredKbs.map((kb) => {
                  const count = docCountByKb[kb.id] ?? 0;
                  const isSelected = selectedKbIds.includes(kb.id);
                  return (
                    <div
                      key={kb.id}
                      className={`group flex items-center justify-between gap-2 rounded-lg px-2 py-2.5 transition-colors ${
                        isSelected ? 'bg-[#F5F6FF]' : 'hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleKb(kb.id)}
                        className="flex min-w-0 flex-1 items-start gap-2.5 text-left cursor-pointer focus-visible:outline-none"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[14px] font-semibold text-[#1F2937]">
                              {kb.name}
                            </span>
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[#6668ED]" strokeWidth={2.5} />
                            )}
                          </div>
                          <div className="mt-0.5 text-[12px] text-[#9CA3AF]">
                            {kb.space}
                          </div>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-sans text-[13.5px] font-medium text-[#F05A66] tabular-nums">
                          {count}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFilterKbId(kb.id);
                            setActiveTab('file');
                          }}
                          title={`查看${kb.name}文档列表`}
                          aria-label={`查看${kb.name}文档列表`}
                          className="flex h-6 w-6 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : filteredDocs.length === 0 ? (
            <div className="py-8 text-center text-[13px] text-slate-400">
              <FolderOpen className="mx-auto mb-2 h-6 w-6 text-slate-300" />
              未找到匹配文件
            </div>
          ) : (
            <div className="divide-y divide-[#F1F2F6]">
              {filteredDocs.map((doc) => {
                const isSelected = selectedDocIds.includes(doc.id);
                return (
                  <div
                    key={doc.id}
                    className={`group flex items-start justify-between gap-2 rounded-lg px-2 py-2.5 transition-colors ${
                      isSelected ? 'bg-[#F5F6FF]' : 'hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleDoc(doc.id)}
                      className="flex min-w-0 flex-1 items-start gap-2 text-left cursor-pointer focus-visible:outline-none"
                    >
                      <FileText
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isSelected ? 'text-[#6668ED]' : 'text-slate-400'
                        }`}
                        strokeWidth={1.8}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[13px] font-medium text-slate-800">
                            {doc.title}
                          </span>
                          {isSelected && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#6668ED]" strokeWidth={2.5} />
                          )}
                        </div>
                        <div className="mt-0.5 truncate text-[11.5px] text-slate-400">
                          {doc.kbName} · {doc.docCode}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPreviewDocument(doc);
                      }}
                      title="预览文档全文"
                      aria-label="预览文档全文"
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-800 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
