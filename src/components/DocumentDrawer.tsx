import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  FilePlus2,
  FileText,
  List,
  MessageSquarePlus,
  Network,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { KnowledgeBase, KnowledgeDocument } from '../types/tawa';
import { KnowledgeGraphView } from './KnowledgeGraphView';

interface DocumentDrawerProps {
  isOpen: boolean;
  previewDoc: KnowledgeDocument | null;
  initialKbFilter?: string | null;
  knowledgeBases: KnowledgeBase[];
  documents: KnowledgeDocument[];
  onClose: () => void;
  onSelectPreviewDoc: (doc: KnowledgeDocument | null) => void;
  onAskAboutDocument: (doc: KnowledgeDocument) => void;
  onAskAboutConcept: (concept: {
    label: string;
    kbId?: string;
    docIds: string[];
    description: string;
  }) => void;
  onAddCustomDocument: (doc: KnowledgeDocument) => void;
  onDeleteCustomDocument: (docId: string) => void;
}

export const DocumentDrawer: React.FC<DocumentDrawerProps> = ({
  isOpen,
  previewDoc,
  initialKbFilter = null,
  knowledgeBases,
  documents,
  onClose,
  onSelectPreviewDoc,
  onAskAboutDocument,
  onAskAboutConcept,
  onAddCustomDocument,
  onDeleteCustomDocument,
}) => {
  const [drawerTab, setDrawerTab] = useState<'list' | 'graph'>('list');
  const [selectedKbId, setSelectedKbId] = useState<string>(initialKbFilter || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showUploadForm, setShowUploadForm] = useState(false);

  // Upload custom document form state
  const [newTitle, setNewTitle] = useState('');
  const [newKbId, setNewKbId] = useState(knowledgeBases[0]?.id ?? 'kb-party');
  const [newDocCode, setNewDocCode] = useState('');
  const [newContent, setNewContent] = useState('');

  React.useEffect(() => {
    if (initialKbFilter) {
      setSelectedKbId(initialKbFilter);
    }
  }, [initialKbFilter]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (selectedKbId !== 'all' && doc.kbId !== selectedKbId) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.docCode.toLowerCase().includes(q) ||
        doc.summary.toLowerCase().includes(q) ||
        doc.content.toLowerCase().includes(q)
      );
    });
  }, [documents, selectedKbId, searchQuery]);

  if (!isOpen) return null;

  const handleImportTextFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    if (!newTitle) {
      setNewTitle(file.name.replace(/\.[^.]+$/, ''));
    }
    setNewContent(text.slice(0, 20000));
    e.target.value = '';
  };

  const handleCreateDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    const targetKb =
      knowledgeBases.find((kb) => kb.id === newKbId) ?? knowledgeBases[0];
    const nowDate = new Date().toISOString().slice(0, 10);
    const created: KnowledgeDocument = {
      id: `doc-custom-${Date.now()}`,
      kbId: targetKb.id,
      kbName: targetKb.name,
      space: targetKb.space,
      title: newTitle.trim(),
      docCode: newDocCode.trim() || `铁塔自定义〔${new Date().getFullYear()}〕新`,
      fileType: 'MD',
      updatedAt: nowDate,
      summary: newContent.trim().replace(/\s+/g, ' ').slice(0, 90) + '...',
      content: newContent.trim(),
      tags: [targetKb.name, '自定义上传'],
      isCustom: true,
    };
    onAddCustomDocument(created);
    setNewTitle('');
    setNewDocCode('');
    setNewContent('');
    setShowUploadForm(false);
    onSelectPreviewDoc(created);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/20 backdrop-blur-[1px]">
      <div
        className={`flex h-full w-full flex-col border-l border-[#EAECEF] bg-white shadow-2xl transition-[max-width] duration-200 ${
          !previewDoc && drawerTab === 'graph' ? 'max-w-[780px]' : 'max-w-[540px]'
        }`}
      >
        {/* Drawer Header */}
        <div className="flex h-[56px] shrink-0 items-center justify-between gap-3 border-b border-[#EFEFF4] px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            {previewDoc ? (
              <button
                type="button"
                onClick={() => onSelectPreviewDoc(null)}
                className="flex items-center gap-1.5 text-[13.5px] font-medium text-slate-600 transition-colors hover:text-slate-900 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{drawerTab === 'graph' ? '返回知识图谱' : '返回知识库列表'}</span>
              </button>
            ) : (
              <>
                <BookOpen className="h-4 w-4 shrink-0 text-[#6668ED]" />
                <h2 className="truncate text-[15px] font-semibold text-slate-900">
                  铁塔知识库空间
                </h2>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!previewDoc && (
              <div className="inline-flex items-center rounded-lg border border-[#DCE0F4] bg-[#F6F7FC] p-[2px]">
                <button
                  type="button"
                  onClick={() => setDrawerTab('list')}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    drawerTab === 'list'
                      ? 'bg-[#6668ED] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  <span>文档列表</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerTab('graph');
                    setShowUploadForm(false);
                  }}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    drawerTab === 'graph'
                      ? 'bg-[#6668ED] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Network className="h-3.5 w-3.5" />
                  <span>知识图谱</span>
                </button>
              </div>
            )}

            {!previewDoc && drawerTab === 'list' && (
              <button
                type="button"
                onClick={() => setShowUploadForm((prev) => !prev)}
                className="flex items-center gap-1.5 rounded-lg bg-[#6668ED] px-3 py-1.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#5557DC] cursor-pointer whitespace-nowrap"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                <span>{showUploadForm ? '取消新增' : '新增文档'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭抽屉"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        {previewDoc ? (
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="tawa-scroll flex-1 overflow-y-auto px-6 py-5">
              <div className="text-[12px] text-slate-400">
                {previewDoc.kbName} · {previewDoc.space} · {previewDoc.docCode}
              </div>
              <h3 className="mt-2 text-[19px] font-semibold leading-snug text-slate-900">
                {previewDoc.title}
              </h3>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-slate-400">
                <span>格式：{previewDoc.fileType}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">更新日期：{previewDoc.updatedAt}</span>
                {previewDoc.tags.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>关键词：{previewDoc.tags.join(' / ')}</span>
                  </>
                )}
              </div>

              <div className="mt-5 rounded-xl border border-[#ECEEF2] bg-[#FAFBFD] p-4">
                <div className="text-[12px] font-medium text-slate-500">核心摘要</div>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-700">
                  {previewDoc.summary}
                </p>
              </div>

              <div className="mt-5">
                <div className="mb-2 text-[12px] font-medium text-slate-500">制度正文条款</div>
                <div className="whitespace-pre-wrap text-[14px] leading-[1.85] text-slate-800">
                  {previewDoc.content}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-between border-t border-[#EFEFF4] px-6 py-3.5">
              {previewDoc.isCustom ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCustomDocument(previewDoc.id);
                    onSelectPreviewDoc(null);
                  }}
                  className="flex items-center gap-1.5 text-[13px] text-rose-500 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>删除自定义文档</span>
                </button>
              ) : (
                <span className="text-[12px] text-slate-400">
                  铁塔内部空间合规文档
                </span>
              )}

              <button
                type="button"
                onClick={() => onAskAboutDocument(previewDoc)}
                className="flex items-center gap-1.5 rounded-xl bg-[#6668ED] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#5456DB] cursor-pointer whitespace-nowrap"
              >
                <MessageSquarePlus className="h-4 w-4" />
                <span>针对此文件提问</span>
              </button>
            </div>
          </div>
        ) : drawerTab === 'graph' ? (
          <KnowledgeGraphView
            knowledgeBases={knowledgeBases}
            documents={documents}
            initialKbFilter={initialKbFilter}
            onPreviewDocument={onSelectPreviewDoc}
            onAskAboutConcept={onAskAboutConcept}
          />
        ) : (
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Upload Custom Document Form */}
            {showUploadForm && (
              <form
                onSubmit={handleCreateDoc}
                className="border-b border-[#EFEFF4] bg-[#FAFBFD] px-5 py-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[13.5px] font-semibold text-slate-800">
                    入库新文档至铁塔知识库
                  </span>
                  <label className="flex items-center gap-1 text-[12px] font-medium text-[#6668ED] hover:underline cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    <span>导入 TXT / MD</span>
                    <input
                      type="file"
                      accept=".txt,.md,.csv"
                      onChange={handleImportTextFile}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <select
                    value={newKbId}
                    onChange={(e) => setNewKbId(e.target.value)}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-[13px] text-slate-800 focus:border-[#6668ED] focus:outline-none"
                  >
                    {knowledgeBases.map((kb) => (
                      <option key={kb.id} value={kb.id}>
                        {kb.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newDocCode}
                    onChange={(e) => setNewDocCode(e.target.value)}
                    placeholder="文号（可选，如 铁塔法务〔2026〕38号）"
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#6668ED] focus:outline-none"
                  />
                </div>

                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="输入制度或业务文档标题"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#6668ED] focus:outline-none"
                />

                <textarea
                  required
                  rows={4}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="粘贴或导入制度正文条款，提交后塔娃AI 即可实时检索引用..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#6668ED] focus:outline-none"
                />

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowUploadForm(false)}
                    className="rounded-lg px-3 py-1.5 text-[12.5px] text-slate-500 hover:bg-slate-200/60 cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#6668ED] px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#5557DC] cursor-pointer"
                  >
                    确认入库
                  </button>
                </div>
              </form>
            )}

            {/* Search & Department Filter */}
            <div className="space-y-3 border-b border-[#EFEFF4] px-5 py-3.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="按标题、文号或正文关键词检索..."
                  className="h-9 w-full rounded-lg bg-[#F3F4F6] pr-3 pl-9 text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6668ED]/25"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedKbId('all')}
                  className={`rounded-lg px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedKbId === 'all'
                      ? 'bg-[#6668ED] text-white'
                      : 'bg-[#F4F5F8] text-slate-600 hover:text-slate-900'
                  }`}
                >
                  全部 ({documents.length})
                </button>
                {knowledgeBases.map((kb) => {
                  const count = documents.filter((d) => d.kbId === kb.id).length;
                  return (
                    <button
                      key={kb.id}
                      type="button"
                      onClick={() => setSelectedKbId(kb.id)}
                      className={`rounded-lg px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        selectedKbId === kb.id
                          ? 'bg-[#6668ED] text-white'
                          : 'bg-[#F4F5F8] text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {kb.name} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Document List */}
            <div className="tawa-scroll flex-1 overflow-y-auto divide-y divide-[#F1F2F6] px-5">
              {filteredDocs.length === 0 ? (
                <div className="py-14 text-center text-[13px] text-slate-400">
                  没有符合条件的知识库文档
                </div>
              ) : (
                filteredDocs.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => onSelectPreviewDoc(doc)}
                    className="flex w-full items-start gap-3 py-3.5 text-left transition-colors hover:bg-slate-50/80 cursor-pointer"
                  >
                    <FileText
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#6668ED]"
                      strokeWidth={1.8}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-medium text-slate-900">
                        {doc.title}
                      </div>
                      <div className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-slate-500">
                        {doc.summary}
                      </div>
                      <div className="mt-1.5 text-[11.5px] text-slate-400 tabular-nums">
                        {doc.kbName} · {doc.docCode} · {doc.updatedAt}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
