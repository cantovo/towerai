export type GraphNodeLevel = 'root' | 'department' | 'concept';
export type GraphEdgeKind = 'hierarchy' | 'relation';

export interface GraphNode {
  id: string;
  label: string;
  level: GraphNodeLevel;
  kbId?: string;
  description: string;
  docIds: string[];
  color: string;
  /** Default coordinates in 720x460 logical canvas (hierarchical layout) */
  hierarchyPos: { x: number; y: number };
  /** Alternate coordinates in 720x460 logical canvas (radial network layout) */
  networkPos: { x: number; y: number };
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  kind: GraphEdgeKind;
  label?: string;
}

export const GRAPH_DOMAIN_COLORS: Record<string, string> = {
  root: '#4F46E5',
  'kb-party': '#E54D62',
  'kb-legal': '#6668ED',
  'kb-quality': '#0D9488',
  'kb-union': '#D97706',
};

export const KNOWLEDGE_GRAPH_NODES: GraphNode[] = [
  // L0 Root
  {
    id: 'node-root',
    label: '铁塔内部空间',
    level: 'root',
    description:
      '中国铁塔企业级统一知识底座，汇聚党建群团、法律合规、质量监督与工会服务四大核心业务域制度与规范。',
    docIds: [],
    color: GRAPH_DOMAIN_COLORS.root,
    hierarchyPos: { x: 360, y: 44 },
    networkPos: { x: 360, y: 230 },
  },

  // L1 Departments
  {
    id: 'node-kb-party',
    label: '党群工作部',
    level: 'department',
    kbId: 'kb-party',
    description: '统筹基层党支部标准化建设、党员先锋攻坚、意识形态审查及党建联建共建工作。',
    docIds: ['doc-party-01', 'doc-party-02', 'doc-party-08'],
    color: GRAPH_DOMAIN_COLORS['kb-party'],
    hierarchyPos: { x: 105, y: 144 },
    networkPos: { x: 215, y: 125 },
  },
  {
    id: 'node-kb-legal',
    label: '法律合规部',
    level: 'department',
    kbId: 'kb-legal',
    description: '负责合同全生命周期审查、合规管理“三张清单”、招采风控红线及数据与能源合规。',
    docIds: ['doc-legal-01', 'doc-legal-02', 'doc-legal-04'],
    color: GRAPH_DOMAIN_COLORS['kb-legal'],
    hierarchyPos: { x: 278, y: 144 },
    networkPos: { x: 505, y: 125 },
  },
  {
    id: 'node-kb-quality',
    label: '质量管理与服务监督部',
    level: 'department',
    kbId: 'kb-quality',
    description: '把控通信站址建设交付质量抽检、运营商SLA服务监督考核及代维穿透式质检。',
    docIds: ['doc-quality-01', 'doc-quality-02', 'doc-quality-03'],
    color: GRAPH_DOMAIN_COLORS['kb-quality'],
    hierarchyPos: { x: 462, y: 144 },
    networkPos: { x: 505, y: 335 },
  },
  {
    id: 'node-kb-union',
    label: '工会',
    level: 'department',
    kbId: 'kb-union',
    description: '保障职工节日福利慰问、困难职工帮扶救助、职代会民主管理与户外爱心驿站建设。',
    docIds: ['doc-union-01', 'doc-union-02', 'doc-union-03'],
    color: GRAPH_DOMAIN_COLORS['kb-union'],
    hierarchyPos: { x: 625, y: 144 },
    networkPos: { x: 215, y: 335 },
  },

  // L2 Concepts — 党群工作部
  {
    id: 'c-party-sanhui',
    label: '三会一课',
    level: 'concept',
    kbId: 'kb-party',
    description: '基层党支部季度党员大会、月度支委会与党小组会及党课留痕标准化制度。',
    docIds: ['doc-party-01', 'doc-party-02', 'doc-party-14'],
    color: GRAPH_DOMAIN_COLORS['kb-party'],
    hierarchyPos: { x: 64, y: 258 },
    networkPos: { x: 92, y: 66 },
  },
  {
    id: 'c-party-lianjian',
    label: '党建联建共建',
    level: 'concept',
    kbId: 'kb-party',
    description: '联合运营商、政企及街道开展资源共享与联建协议合作，须履行合规双审。',
    docIds: ['doc-party-15', 'doc-party-06'],
    color: GRAPH_DOMAIN_COLORS['kb-party'],
    hierarchyPos: { x: 142, y: 338 },
    networkPos: { x: 295, y: 50 },
  },
  {
    id: 'c-party-tuji',
    label: '党员突击队',
    level: 'concept',
    kbId: 'kb-party',
    description: '围绕5G疑难站址攻坚与防汛抗台通信抢险组建的一线党员先锋攻坚载体。',
    docIds: ['doc-party-09', 'doc-party-08', 'doc-party-17'],
    color: GRAPH_DOMAIN_COLORS['kb-party'],
    hierarchyPos: { x: 78, y: 408 },
    networkPos: { x: 84, y: 174 },
  },

  // L2 Concepts — 法律合规部
  {
    id: 'c-legal-contract',
    label: '合同审查与用印',
    level: 'concept',
    kbId: 'kb-legal',
    description: '覆盖合同起草、重大变更审批（金额>10%或50万元）及防篡改用印核验。',
    docIds: ['doc-legal-01', 'doc-legal-07', 'doc-legal-02'],
    color: GRAPH_DOMAIN_COLORS['kb-legal'],
    hierarchyPos: { x: 248, y: 258 },
    networkPos: { x: 432, y: 52 },
  },
  {
    id: 'c-legal-lease',
    label: '站址租赁与维权',
    level: 'concept',
    kbId: 'kb-legal',
    description: '规范站址场租权属核验、合规转供电条款及物业恶意断电证据固定维权。',
    docIds: ['doc-legal-03', 'doc-legal-06'],
    color: GRAPH_DOMAIN_COLORS['kb-legal'],
    hierarchyPos: { x: 330, y: 332 },
    networkPos: { x: 632, y: 158 },
  },
  {
    id: 'c-legal-procurement',
    label: '招采合规红线',
    level: 'concept',
    kbId: 'kb-legal',
    description: '严禁化整为零、围标串标，建立全网供应商廉洁承诺与违规黑名单禁入机制。',
    docIds: ['doc-legal-04', 'doc-legal-10'],
    color: GRAPH_DOMAIN_COLORS['kb-legal'],
    hierarchyPos: { x: 242, y: 408 },
    networkPos: { x: 626, y: 66 },
  },
  {
    id: 'c-legal-energy',
    label: '数据与换电合规',
    level: 'concept',
    kbId: 'kb-legal',
    description: '落实视联与换电用户信息最小必要原则、安全责任险及换电柜消防验收审查。',
    docIds: ['doc-legal-05', 'doc-legal-11', 'doc-legal-09'],
    color: GRAPH_DOMAIN_COLORS['kb-legal'],
    hierarchyPos: { x: 356, y: 416 },
    networkPos: { x: 360, y: 132 },
  },

  // L2 Concepts — 质量管理与服务监督部
  {
    id: 'c-quality-delivery',
    label: '站址交付抽检',
    level: 'concept',
    kbId: 'kb-quality',
    description: '新交付站址季度15%飞检，红牌问题7日闭环、黄牌15日闭环及结算扣罚。',
    docIds: ['doc-quality-01'],
    color: GRAPH_DOMAIN_COLORS['kb-quality'],
    hierarchyPos: { x: 438, y: 258 },
    networkPos: { x: 634, y: 274 },
  },
  {
    id: 'c-quality-sla',
    label: '运营商SLA考核',
    level: 'concept',
    kbId: 'kb-quality',
    description: '退服率≤1.2%、发电及时率≥97.5%基准线监控及服务质量红绿灯预警。',
    docIds: ['doc-quality-02'],
    color: GRAPH_DOMAIN_COLORS['kb-quality'],
    hierarchyPos: { x: 514, y: 338 },
    networkPos: { x: 616, y: 394 },
  },
  {
    id: 'c-quality-maint',
    label: '代维穿透式监督',
    level: 'concept',
    kbId: 'kb-quality',
    description: 'AI图像质检叠加无预告暗访，严查虚假巡检并联动供应商信用黑名单。',
    docIds: ['doc-quality-03'],
    color: GRAPH_DOMAIN_COLORS['kb-quality'],
    hierarchyPos: { x: 468, y: 412 },
    networkPos: { x: 462, y: 418 },
  },

  // L2 Concepts — 工会
  {
    id: 'c-union-welfare',
    label: '节日福利与慰问',
    level: 'concept',
    kbId: 'kb-union',
    description: '七大法定节日年度2100元上限慰问标准、生日慰问及合规集采消费帮扶。',
    docIds: ['doc-union-01', 'doc-union-05', 'doc-union-07'],
    color: GRAPH_DOMAIN_COLORS['kb-union'],
    hierarchyPos: { x: 646, y: 258 },
    networkPos: { x: 96, y: 286 },
  },
  {
    id: 'c-union-aid',
    label: '困难帮扶与EAP',
    level: 'concept',
    kbId: 'kb-union',
    description: 'A/B/C三级困难职工精准建档救助、金秋助学资助及24小时心理关爱服务。',
    docIds: ['doc-union-02', 'doc-union-10', 'doc-union-09'],
    color: GRAPH_DOMAIN_COLORS['kb-union'],
    hierarchyPos: { x: 656, y: 342 },
    networkPos: { x: 102, y: 396 },
  },
  {
    id: 'c-union-station',
    label: '爱心驿站与小家',
    level: 'concept',
    kbId: 'kb-union',
    description: '依托网格职工小家与铁塔换电网点共建户外劳动者与一线维护暖心驿站。',
    docIds: ['doc-union-04', 'doc-union-08'],
    color: GRAPH_DOMAIN_COLORS['kb-union'],
    hierarchyPos: { x: 586, y: 414 },
    networkPos: { x: 254, y: 420 },
  },
  {
    id: 'c-union-congress',
    label: '职代会与调解',
    level: 'concept',
    kbId: 'kb-union',
    description: '薪酬福利方案职代会无记名表决与劳动争议15日内部调解保障机制。',
    docIds: ['doc-union-03', 'doc-union-11'],
    color: GRAPH_DOMAIN_COLORS['kb-union'],
    hierarchyPos: { x: 572, y: 258 },
    networkPos: { x: 344, y: 344 },
  },
];

export const KNOWLEDGE_GRAPH_EDGES: GraphEdge[] = [
  // L0 -> L1 Hierarchy
  { id: 'e-r-party', source: 'node-root', target: 'node-kb-party', kind: 'hierarchy' },
  { id: 'e-r-legal', source: 'node-root', target: 'node-kb-legal', kind: 'hierarchy' },
  { id: 'e-r-quality', source: 'node-root', target: 'node-kb-quality', kind: 'hierarchy' },
  { id: 'e-r-union', source: 'node-root', target: 'node-kb-union', kind: 'hierarchy' },

  // L1 -> L2 Hierarchy (党群)
  { id: 'e-p-1', source: 'node-kb-party', target: 'c-party-sanhui', kind: 'hierarchy' },
  { id: 'e-p-2', source: 'node-kb-party', target: 'c-party-lianjian', kind: 'hierarchy' },
  { id: 'e-p-3', source: 'node-kb-party', target: 'c-party-tuji', kind: 'hierarchy' },

  // L1 -> L2 Hierarchy (法务)
  { id: 'e-l-1', source: 'node-kb-legal', target: 'c-legal-contract', kind: 'hierarchy' },
  { id: 'e-l-2', source: 'node-kb-legal', target: 'c-legal-lease', kind: 'hierarchy' },
  { id: 'e-l-3', source: 'node-kb-legal', target: 'c-legal-procurement', kind: 'hierarchy' },
  { id: 'e-l-4', source: 'node-kb-legal', target: 'c-legal-energy', kind: 'hierarchy' },

  // L1 -> L2 Hierarchy (质监)
  { id: 'e-q-1', source: 'node-kb-quality', target: 'c-quality-delivery', kind: 'hierarchy' },
  { id: 'e-q-2', source: 'node-kb-quality', target: 'c-quality-sla', kind: 'hierarchy' },
  { id: 'e-q-3', source: 'node-kb-quality', target: 'c-quality-maint', kind: 'hierarchy' },

  // L1 -> L2 Hierarchy (工会)
  { id: 'e-u-1', source: 'node-kb-union', target: 'c-union-welfare', kind: 'hierarchy' },
  { id: 'e-u-2', source: 'node-kb-union', target: 'c-union-aid', kind: 'hierarchy' },
  { id: 'e-u-3', source: 'node-kb-union', target: 'c-union-station', kind: 'hierarchy' },
  { id: 'e-u-4', source: 'node-kb-union', target: 'c-union-congress', kind: 'hierarchy' },

  // Cross-Department Associative Business Relations
  {
    id: 'rel-1',
    source: 'c-party-lianjian',
    target: 'c-legal-contract',
    kind: 'relation',
    label: '协议双审',
  },
  {
    id: 'rel-2',
    source: 'c-quality-delivery',
    target: 'c-legal-contract',
    kind: 'relation',
    label: '违约扣罚',
  },
  {
    id: 'rel-3',
    source: 'c-quality-maint',
    target: 'c-legal-procurement',
    kind: 'relation',
    label: '黑名单联动',
  },
  {
    id: 'rel-4',
    source: 'c-party-tuji',
    target: 'c-quality-sla',
    kind: 'relation',
    label: '抢险保通',
  },
  {
    id: 'rel-5',
    source: 'c-legal-lease',
    target: 'c-quality-sla',
    kind: 'relation',
    label: '维权防退服',
  },
  {
    id: 'rel-6',
    source: 'c-legal-energy',
    target: 'c-union-station',
    kind: 'relation',
    label: '换电驿站共建',
  },
  {
    id: 'rel-7',
    source: 'c-union-welfare',
    target: 'c-legal-procurement',
    kind: 'relation',
    label: '合规集采',
  },
  {
    id: 'rel-8',
    source: 'c-union-congress',
    target: 'node-kb-legal',
    kind: 'relation',
    label: '制度合规审议',
  },
];
