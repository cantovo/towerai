import type { CitationItem, KnowledgeDocument } from '../types/tawa';

function extractTokens(text: string): string[] {
  const normalized = text.toLowerCase().replace(/[^\u4e00-\u9fa5a-z0-9]+/g, ' ').trim();
  if (!normalized) return [];

  const tokens = new Set<string>();
  const segments = normalized.split(/\s+/);

  for (const seg of segments) {
    if (!seg) continue;
    if (/^[a-z0-9]+$/.test(seg)) {
      if (seg.length >= 2) tokens.add(seg);
      continue;
    }
    // Chinese character bi-grams and tri-grams for accurate Chinese semantic matching
    if (seg.length <= 4) {
      tokens.add(seg);
    }
    for (let i = 0; i < seg.length - 1; i++) {
      tokens.add(seg.slice(i, i + 2));
      if (i < seg.length - 2) {
        tokens.add(seg.slice(i, i + 3));
      }
    }
  }
  return Array.from(tokens);
}

export function retrieveRelevantDocuments(
  query: string,
  allDocs: KnowledgeDocument[],
  selectedKbIds: string[],
  selectedDocIds: string[],
  topK = 4
): { citations: CitationItem[]; matchedDocs: KnowledgeDocument[] } {
  // Determine candidate pool
  let candidates = allDocs;
  if (selectedDocIds.length > 0 || selectedKbIds.length > 0) {
    const docSet = new Set(selectedDocIds);
    const kbSet = new Set(selectedKbIds);
    candidates = allDocs.filter((doc) => docSet.has(doc.id) || kbSet.has(doc.kbId));
  }

  if (candidates.length === 0) {
    candidates = allDocs;
  }

  const tokens = extractTokens(query);

  const scored = candidates.map((doc) => {
    const titleLower = doc.title.toLowerCase();
    const tagsLower = doc.tags.join(' ').toLowerCase();
    const summaryLower = doc.summary.toLowerCase();
    const contentLower = doc.content.toLowerCase();
    const kbLower = doc.kbName.toLowerCase();

    let score = 0;
    if (selectedDocIds.includes(doc.id)) {
      score += 18; // Strongly prioritize explicitly pinned files
    }

    for (const token of tokens) {
      if (titleLower.includes(token)) score += 6;
      if (tagsLower.includes(token)) score += 5;
      if (kbLower.includes(token)) score += 3;
      if (summaryLower.includes(token)) score += 3;
      if (contentLower.includes(token)) score += 2;
    }

    return { doc, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // If query matched specific docs, keep positive matches; otherwise if user explicitly narrowed scope, return top scoped docs
  const positiveMatches = scored.filter((item) => item.score > 0);
  const selected =
    positiveMatches.length > 0
      ? positiveMatches.slice(0, topK)
      : selectedDocIds.length > 0 || selectedKbIds.length > 0
      ? scored.slice(0, Math.min(topK, 3))
      : scored.slice(0, 2);

  const maxScore = Math.max(selected[0]?.score ?? 1, 1);

  const citations: CitationItem[] = selected.map(({ doc, score }) => ({
    docId: doc.id,
    title: doc.title,
    kbName: doc.kbName,
    docCode: doc.docCode,
    excerpt: doc.summary,
    score: Math.min(99, Math.max(68, Math.round((score / maxScore) * 96))),
  }));

  return {
    citations,
    matchedDocs: selected.map((s) => s.doc),
  };
}
