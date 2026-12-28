import type { AgentOption, ModelEngineOption, ReasoningModeOption } from '../types/tawa';

export const AGENT_OPTIONS: AgentOption[] = [
  {
    id: 'qa',
    label: '知识问答',
    description: '基于铁塔内部知识库精准检索制度条款与业务流程',
    systemRole:
      '你是“塔娃AI”企业知识库智能问答专家。请严格围绕中国铁塔内部知识库检索到的制度条款、文件编号和事实依据进行准确、清晰、结构化的解答，并在关键依据处标注引用来源。',
  },
  {
    id: 'compliance',
    label: '合规审查',
    description: '识别合同、招采、授权与业务执行中的法律合规风险',
    systemRole:
      '你是“塔娃AI”法律与合规审查智能体。请从合规风险点、适用制度条款、红线警示及整改建议四个维度输出严谨的合规审查意见。',
  },
  {
    id: 'drafting',
    label: '公文写作',
    description: '按企业标准格式起草通知、会议纪要、请示与党建材料',
    systemRole:
      '你是“塔娃AI”企业公文写作智能体。请遵循国企规范公文体例（标题、主送机关、正文结构、落款规范），结合知识库要求撰写严谨、精炼、可直接使用的公文稿件。',
  },
  {
    id: 'quality',
    label: '质量督办',
    description: '围绕基站运维质量、服务监督考核与问题闭环整改分析',
    systemRole:
      '你是“塔娃AI”质量管理与服务监督督办智能体。请聚焦指标达标率、根因定位、时限要求及闭环整改清单，给出可落地的监督与考核建议。',
  },
];

export const MODEL_ENGINE_OPTIONS: ModelEngineOption[] = [
  {
    id: 'wanxiang',
    label: '塔智万象',
    description: '综合主力模型 · 平衡理解深度与响应速度',
    thinkingLevel: 'medium',
  },
  {
    id: 'jisu',
    label: '塔智极速',
    description: '高并发轻量响应 · 适合快速查条款与简明摘要',
    thinkingLevel: 'minimal',
  },
  {
    id: 'jingyan',
    label: '塔智精研',
    description: '深度分析增强 · 适合跨文档比对与复杂合规研判',
    thinkingLevel: 'high',
  },
];

export const REASONING_MODE_OPTIONS: ReasoningModeOption[] = [
  {
    id: 'smart',
    label: '智能推理',
    description: '自动匹配检索深度与逻辑推演路径',
    thinkingOverride: 'medium',
    showThoughtProcess: true,
  },
  {
    id: 'deep',
    label: '深度思考',
    description: '展示完整推理链条并进行多条款交叉核验',
    thinkingOverride: 'high',
    showThoughtProcess: true,
  },
  {
    id: 'fast',
    label: '快速直答',
    description: '省略中间推演，直给结论与出处',
    thinkingOverride: 'minimal',
    showThoughtProcess: false,
  },
];

export const QUICK_PROMPTS: Array<{
  kbId: string;
  label: string;
  prompt: string;
}> = [
  {
    kbId: 'kb-party',
    label: '党群工作部',
    prompt: '基层党支部“三会一课”的频次要求和会议记录规范有哪些？',
  },
  {
    kbId: 'kb-legal',
    label: '法律合规部',
    prompt: '合同重大变更和用印审批需要满足哪些合规审查流程？',
  },
  {
    kbId: 'kb-quality',
    label: '质量管理与服务监督部',
    prompt: '站址交付质量抽检不合格时，整改闭环时限和考核标准是什么？',
  },
  {
    kbId: 'kb-union',
    label: '工会',
    prompt: '员工传统节日慰问品发放标准以及职工困难帮扶申请条件是什么？',
  },
];
