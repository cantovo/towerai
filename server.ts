import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { AGENT_OPTIONS, MODEL_ENGINE_OPTIONS, REASONING_MODE_OPTIONS } from './src/data/config.ts';
import { INITIAL_KNOWLEDGE_DOCUMENTS } from './src/data/knowledgeBases.ts';
import { retrieveRelevantDocuments } from './src/utils/retrieval.ts';
import type {
  AgentId,
  AttachmentItem,
  KnowledgeDocument,
  ModelEngineId,
  ReasoningModeId,
} from './src/types/tawa.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface ChatRequestBody {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  agentId?: AgentId;
  modelId?: ModelEngineId;
  reasoningId?: ReasoningModeId;
  selectedKbIds?: string[];
  selectedDocIds?: string[];
  customDocuments?: KnowledgeDocument[];
  attachments?: AttachmentItem[];
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('未检测到有效的 GEMINI_API_KEY，请在 Settings > Secrets 面板配置 API 密钥。');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function writeSseEvent(res: express.Response, event: string, data: unknown) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req, res) => {
    const body = req.body as ChatRequestBody;
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    const attachments = Array.isArray(body?.attachments) ? body.attachments : [];

    if (!message && attachments.length === 0) {
      res.status(400).json({ error: '请输入问题或上传附件。' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    try {
      const ai = getGeminiClient();

      const agent =
        AGENT_OPTIONS.find((a) => a.id === body.agentId) ?? AGENT_OPTIONS[0];
      const modelEngine =
        MODEL_ENGINE_OPTIONS.find((m) => m.id === body.modelId) ?? MODEL_ENGINE_OPTIONS[0];
      const reasoningMode =
        REASONING_MODE_OPTIONS.find((r) => r.id === body.reasoningId) ?? REASONING_MODE_OPTIONS[0];

      const selectedKbIds = Array.isArray(body.selectedKbIds) ? body.selectedKbIds : [];
      const selectedDocIds = Array.isArray(body.selectedDocIds) ? body.selectedDocIds : [];
      const customDocs = Array.isArray(body.customDocuments) ? body.customDocuments : [];

      const allDocs = [...INITIAL_KNOWLEDGE_DOCUMENTS, ...customDocs];
      const { citations, matchedDocs } = retrieveRelevantDocuments(
        message,
        allDocs,
        selectedKbIds,
        selectedDocIds,
        4
      );

      // Immediately stream matched knowledge base citations to the client
      writeSseEvent(res, 'citations', { citations });

      const kbContextBlock =
        matchedDocs.length > 0
          ? matchedDocs
              .map(
                (doc, idx) =>
                  `[参考资料 ${idx + 1}]
所属知识库：${doc.kbName}（${doc.space}）
文件名称：${doc.title}
文件编号：${doc.docCode}
更新时间：${doc.updatedAt}
摘要：${doc.summary}
正文条款：
${doc.content}`
              )
              .join('\n\n---\n\n')
          : '当前未检索到直接匹配的内部条款，请基于企业通用合规与管理最佳实践审慎回答，并提醒用户核对最新内部发文。';

      const scopeNote =
        selectedDocIds.length > 0
          ? `用户已指定聚焦文件数：${selectedDocIds.length} 份。`
          : selectedKbIds.length > 0
          ? `用户已限定检索知识库范围：${Array.from(
              new Set(matchedDocs.map((d) => d.kbName))
            ).join('、')}。`
          : '检索范围：铁塔全量内部知识库（党群工作部、法律合规部、质量管理与服务监督部、工会）。';

      const systemInstruction = `${agent.systemRole}

当前运行配置：
- 智能体模式：${agent.label}
- 模型引擎：${modelEngine.label}
- 推理模式：${reasoningMode.label}
- ${scopeNote}

回答规范要求：
1. 全程使用专业、清晰、自然流畅的简体中文作答，使用 Markdown 结构化排版（小标题、编号要点、必要时使用表格）。
2. 优先依据下方提供的【铁塔知识库检索内容】进行作答，在引用关键标准、金额、时限或流程时，请自然注明文件名称或文号（例如：依据《基层党支部“三会一课”标准化实施细则》（铁塔党群〔2026〕1号））。
3. 若问题超出已检索资料覆盖范围，请坦诚说明知识库中未见明确条文，并给出严谨的通用合规建议，切勿编造不存在的铁塔文号。
4. 若用户上传了附件（文档或图片），请结合附件内容与知识库制度一并分析解答。

【铁塔知识库检索内容】
${kbContextBlock}`;

      // Choose thinking level based on reasoning mode & engine
      const thinkingLevel: 'minimal' | 'medium' | 'high' =
        reasoningMode.id === 'deep' || modelEngine.id === 'jingyan'
          ? 'high'
          : reasoningMode.id === 'fast' || modelEngine.id === 'jisu'
          ? 'minimal'
          : 'medium';

      // Build multi-turn stateless input array
      const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
      const historyContext =
        history.length > 0
          ? history
              .map((h) => `${h.role === 'user' ? '用户' : '塔娃AI'}：${h.content}`)
              .join('\n\n')
          : '';

      const contentBlocks: Array<
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'document'; mime_type: string; data: string }
      > = [];

      const textAttachments: string[] = [];

      for (const att of attachments) {
        if (att.base64Data && att.mimeType.startsWith('image/')) {
          contentBlocks.push({
            type: 'image',
            mime_type: att.mimeType,
            data: att.base64Data,
          });
        } else if (att.base64Data && att.mimeType === 'application/pdf') {
          contentBlocks.push({
            type: 'document',
            mime_type: 'application/pdf',
            data: att.base64Data,
          });
        } else if (att.textContent) {
          textAttachments.push(
            `【附件：${att.name}】\n${att.textContent.slice(0, 12000)}`
          );
        }
      }

      const combinedPromptParts: string[] = [];
      if (historyContext) {
        combinedPromptParts.push(`【历史对话上下文】\n${historyContext}`);
      }
      if (textAttachments.length > 0) {
        combinedPromptParts.push(textAttachments.join('\n\n'));
      }
      combinedPromptParts.push(
        `【当前用户提问】\n${message || '请分析我上传的附件内容并结合铁塔知识库给出建议。'}`
      );

      contentBlocks.push({
        type: 'text',
        text: combinedPromptParts.join('\n\n'),
      });

      const interactionInput =
        contentBlocks.length === 1 && contentBlocks[0].type === 'text'
          ? contentBlocks[0].text
          : contentBlocks;

      const stream = await ai.interactions.create({
        model: 'gemini-helium',
        input: interactionInput,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: thinkingLevel,
        },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (event.event_type === 'step.delta') {
          const delta = event.delta as {
            type?: string;
            text?: string;
            content?: { type?: string; text?: string };
          };

          if (delta?.type === 'text' && delta.text) {
            writeSseEvent(res, 'delta', { text: delta.text });
          } else if (
            delta?.type === 'thought_summary' &&
            delta.content?.type === 'text' &&
            delta.content.text
          ) {
            if (reasoningMode.showThoughtProcess) {
              writeSseEvent(res, 'thought', { text: delta.content.text });
            }
          }
        }
      }

      writeSseEvent(res, 'done', { ok: true });
      res.end();
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : '大模型服务暂时不可用，请稍后重试。';
      let friendlyMsg = errorMsg;
      if (errorMsg.includes('API_KEY_INVALID') || errorMsg.includes('PERMISSION_DENIED')) {
        friendlyMsg =
          'API 密钥无效或无权限，请在 Settings > Secrets 面板检查您的 GEMINI_API_KEY 配置。';
      } else if (errorMsg.includes('RESOURCE_EXHAUSTED') || errorMsg.includes('429')) {
        friendlyMsg =
          '当前请求配额已达上限，请稍后再试或在 Settings > Secrets 中检查配额设置。';
      }
      writeSseEvent(res, 'error', { message: friendlyMsg });
      res.end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`塔娃AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
