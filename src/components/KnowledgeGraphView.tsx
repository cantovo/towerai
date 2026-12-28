import React, { useMemo, useRef, useState } from 'react';
import {
  FileText,
  GitBranch,
  Link2,
  Maximize2,
  MessageSquarePlus,
  Network,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  KNOWLEDGE_GRAPH_EDGES,
  KNOWLEDGE_GRAPH_NODES,
  type GraphEdge,
  type GraphNode,
} from '../data/knowledgeGraph';
import type { KnowledgeBase, KnowledgeDocument } from '../types/tawa';

interface KnowledgeGraphViewProps {
  knowledgeBases: KnowledgeBase[];
  documents: KnowledgeDocument[];
  initialKbFilter?: string | null;
  onPreviewDocument: (doc: KnowledgeDocument) => void;
  onAskAboutConcept: (concept: {
    label: string;
    kbId?: string;
    docIds: string[];
    description: string;
  }) => void;
}

type LayoutMode = 'hierarchy' | 'network';

interface Point {
  x: number;
  y: number;
}

const VIEWBOX_W = 720;
const VIEWBOX_H = 460;

export const KnowledgeGraphView: React.FC<KnowledgeGraphViewProps> = ({
  knowledgeBases,
  documents,
  initialKbFilter = null,
  onPreviewDocument,
  onAskAboutConcept,
}) => {
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('hierarchy');
  const [domainFilter, setDomainFilter] = useState<string>(initialKbFilter || 'all');
  const [showHierarchyEdges, setShowHierarchyEdges] = useState(true);
  const [showRelationEdges, setShowRelationEdges] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('c-legal-contract');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  // Interactive pan/zoom & node dragging state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
  const [customPositions, setCustomPositions] = useState<Record<string, Point>>({});
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  const svgRef = useRef<SVGSVGElement>(null);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  // Sync if caller changes initialKbFilter
  React.useEffect(() => {
    if (initialKbFilter) {
      setDomainFilter(initialKbFilter);
      const deptNode = KNOWLEDGE_GRAPH_NODES.find(
        (n) => n.level === 'department' && n.kbId === initialKbFilter
      );
      if (deptNode) setSelectedNodeId(deptNode.id);
    }
  }, [initialKbFilter]);

  const getNodePos = (node: GraphNode): Point => {
    if (customPositions[node.id]) return customPositions[node.id];
    return layoutMode === 'hierarchy' ? node.hierarchyPos : node.networkPos;
  };

  // Compute visible nodes and edges given domainFilter & layer toggles
  const { visibleNodeIds, visibleEdges } = useMemo(() => {
    const activeEdges = KNOWLEDGE_GRAPH_EDGES.filter((edge) => {
      if (edge.kind === 'hierarchy' && !showHierarchyEdges) return false;
      if (edge.kind === 'relation' && !showRelationEdges) return false;
      return true;
    });

    if (domainFilter === 'all') {
      return {
        visibleNodeIds: new Set(KNOWLEDGE_GRAPH_NODES.map((n) => n.id)),
        visibleEdges: activeEdges,
      };
    }

    const coreIds = new Set<string>(['node-root']);
    for (const node of KNOWLEDGE_GRAPH_NODES) {
      if (node.kbId === domainFilter) {
        coreIds.add(node.id);
      }
    }

    // Keep cross-domain relation peers visible so cross-department links remain legible
    const expandedIds = new Set<string>(coreIds);
    const filteredEdges: GraphEdge[] = [];

    for (const edge of activeEdges) {
      const srcIn = coreIds.has(edge.source);
      const tgtIn = coreIds.has(edge.target);
      if (edge.kind === 'hierarchy' && srcIn && tgtIn) {
        filteredEdges.push(edge);
      } else if (edge.kind === 'relation' && (srcIn || tgtIn)) {
        filteredEdges.push(edge);
        expandedIds.add(edge.source);
        expandedIds.add(edge.target);
      }
    }

    return {
      visibleNodeIds: expandedIds,
      visibleEdges: filteredEdges,
    };
  }, [domainFilter, showHierarchyEdges, showRelationEdges]);

  const activeFocusId = hoveredNodeId ?? selectedNodeId;

  // Adjacency set for highlighting active focus node + neighbors
  const { highlightedNodes, highlightedEdges } = useMemo(() => {
    const nSet = new Set<string>();
    const eSet = new Set<string>();
    if (!activeFocusId) return { highlightedNodes: nSet, highlightedEdges: eSet };

    nSet.add(activeFocusId);
    for (const edge of visibleEdges) {
      if (edge.source === activeFocusId || edge.target === activeFocusId) {
        eSet.add(edge.id);
        nSet.add(edge.source);
        nSet.add(edge.target);
      }
    }
    return { highlightedNodes: nSet, highlightedEdges: eSet };
  }, [activeFocusId, visibleEdges]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, GraphNode>();
    for (const n of KNOWLEDGE_GRAPH_NODES) map.set(n.id, n);
    return map;
  }, []);

  const selectedNode = nodeMap.get(selectedNodeId) ?? KNOWLEDGE_GRAPH_NODES[0];

  // Related cross-department edges and hierarchy info for selected node
  const selectedRelations = useMemo(() => {
    return KNOWLEDGE_GRAPH_EDGES.filter(
      (e) =>
        e.kind === 'relation' &&
        (e.source === selectedNode.id || e.target === selectedNode.id)
    ).map((edge) => {
      const peerId = edge.source === selectedNode.id ? edge.target : edge.source;
      const peer = nodeMap.get(peerId);
      const direction = edge.source === selectedNode.id ? 'out' : 'in';
      return { edge, peer, direction };
    });
  }, [selectedNode, nodeMap]);

  const selectedParent = useMemo(() => {
    const parentEdge = KNOWLEDGE_GRAPH_EDGES.find(
      (e) => e.kind === 'hierarchy' && e.target === selectedNode.id
    );
    return parentEdge ? nodeMap.get(parentEdge.source) ?? null : null;
  }, [selectedNode, nodeMap]);

  const selectedChildren = useMemo(() => {
    return KNOWLEDGE_GRAPH_EDGES.filter(
      (e) => e.kind === 'hierarchy' && e.source === selectedNode.id
    )
      .map((e) => nodeMap.get(e.target))
      .filter((n): n is GraphNode => Boolean(n));
  }, [selectedNode, nodeMap]);

  const linkedDocuments = useMemo(() => {
    if (selectedNode.level === 'root') {
      return documents.slice(0, 4);
    }
    if (selectedNode.docIds.length > 0) {
      const idSet = new Set(selectedNode.docIds);
      return documents.filter((d) => idSet.has(d.id));
    }
    if (selectedNode.kbId) {
      return documents.filter((d) => d.kbId === selectedNode.kbId).slice(0, 4);
    }
    return [];
  }, [selectedNode, documents]);

  // Convert screen delta to SVG logical coordinates
  const getSvgScale = () => {
    const svg = svgRef.current;
    if (!svg) return { sx: 1, sy: 1 };
    const rect = svg.getBoundingClientRect();
    return {
      sx: VIEWBOX_W / Math.max(rect.width, 1),
      sy: VIEWBOX_H / Math.max(rect.height, 1),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingNodeId) return;
    setIsPanning(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleNodePointerDown = (e: React.PointerEvent, node: GraphNode) => {
    e.stopPropagation();
    const pos = getNodePos(node);
    setDraggingNodeId(node.id);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      originX: pos.x,
      originY: pos.y,
      moved: false,
    };
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragStartRef.current) return;
    const dxScreen = e.clientX - dragStartRef.current.clientX;
    const dyScreen = e.clientY - dragStartRef.current.clientY;
    if (Math.abs(dxScreen) > 3 || Math.abs(dyScreen) > 3) {
      dragStartRef.current.moved = true;
    }

    const { sx, sy } = getSvgScale();

    if (draggingNodeId) {
      const nextX = dragStartRef.current.originX + (dxScreen * sx) / zoom;
      const nextY = dragStartRef.current.originY + (dyScreen * sy) / zoom;
      setCustomPositions((prev) => ({
        ...prev,
        [draggingNodeId]: {
          x: Math.max(46, Math.min(VIEWBOX_W - 46, nextX)),
          y: Math.max(28, Math.min(VIEWBOX_H - 28, nextY)),
        },
      }));
    } else if (isPanning) {
      setPan({
        x: dragStartRef.current.originX + dxScreen * sx,
        y: dragStartRef.current.originY + dyScreen * sy,
      });
    }
  };

  const handlePointerUp = () => {
    if (draggingNodeId && dragStartRef.current && !dragStartRef.current.moved) {
      setSelectedNodeId(draggingNodeId);
    }
    setDraggingNodeId(null);
    setIsPanning(false);
    dragStartRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    setZoom((prev) => Math.max(0.65, Math.min(1.85, Number((prev * factor).toFixed(2)))));
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setCustomPositions({});
  };

  const handleLayoutChange = (mode: LayoutMode) => {
    setLayoutMode(mode);
    setCustomPositions({});
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Compute smooth curved path between two points
  const buildEdgePath = (src: Point, tgt: Point, kind: GraphEdge['kind']) => {
    if (kind === 'hierarchy' && layoutMode === 'hierarchy') {
      const midY = (src.y + tgt.y) / 2;
      return {
        d: `M ${src.x} ${src.y} C ${src.x} ${midY}, ${tgt.x} ${midY}, ${tgt.x} ${tgt.y}`,
        labelPos: { x: (src.x + tgt.x) / 2, y: midY },
      };
    }

    // Gentle arc curve for cross-domain relations or radial network links
    const dx = tgt.x - src.x;
    const dy = tgt.y - src.y;
    const dist = Math.hypot(dx, dy) || 1;
    const curvature = kind === 'relation' ? Math.min(48, dist * 0.22) : Math.min(18, dist * 0.08);
    const nx = -dy / dist;
    const ny = dx / dist;
    const cx = (src.x + tgt.x) / 2 + nx * curvature;
    const cy = (src.y + tgt.y) / 2 + ny * curvature;
    // Midpoint on quadratic bezier at t=0.5
    const lx = 0.25 * src.x + 0.5 * cx + 0.25 * tgt.x;
    const ly = 0.25 * src.y + 0.5 * cy + 0.25 * tgt.y;

    return {
      d: `M ${src.x} ${src.y} Q ${cx} ${cy} ${tgt.x} ${tgt.y}`,
      labelPos: { x: lx, y: ly },
    };
  };

  const levelBadgeLabel =
    selectedNode.level === 'root'
      ? '知识库根空间'
      : selectedNode.level === 'department'
      ? '一级业务域'
      : '二级核心概念';

  const visibleNodes = KNOWLEDGE_GRAPH_NODES.filter((n) => visibleNodeIds.has(n.id));
  const relationEdgeCount = visibleEdges.filter((e) => e.kind === 'relation').length;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Top Toolbar: Layout switch, Department filter, Layer toggles */}
      <div className="shrink-0 space-y-2.5 border-b border-[#EFEFF4] bg-white px-5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Layout Mode Segmented Switch */}
          <div className="inline-flex items-center rounded-lg border border-[#DCE0F4] bg-[#F6F7FC] p-0.5">
            <button
              type="button"
              onClick={() => handleLayoutChange('hierarchy')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                layoutMode === 'hierarchy'
                  ? 'bg-[#6668ED] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>层级视图</span>
            </button>
            <button
              type="button"
              onClick={() => handleLayoutChange('network')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                layoutMode === 'network'
                  ? 'bg-[#6668ED] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Network className="h-3.5 w-3.5" />
              <span>关联网络</span>
            </button>
          </div>

          {/* Edge Layer Toggles + Zoom Controls */}
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-[12px] text-slate-600 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={showHierarchyEdges}
                onChange={(e) => setShowHierarchyEdges(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#6668ED]"
              />
              <span>层级关系</span>
            </label>
            <label className="flex items-center gap-1.5 text-[12px] text-slate-600 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={showRelationEdges}
                onChange={(e) => setShowRelationEdges(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#6668ED]"
              />
              <span>跨部门关联 ({relationEdgeCount})</span>
            </label>
          </div>
        </div>

        {/* Department Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDomainFilter('all')}
            className={`rounded-lg px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              domainFilter === 'all'
                ? 'bg-[#6668ED] text-white'
                : 'bg-[#F4F5F8] text-slate-600 hover:text-slate-900'
            }`}
          >
            全部业务域
          </button>
          {knowledgeBases.map((kb) => (
            <button
              key={kb.id}
              type="button"
              onClick={() => {
                setDomainFilter(kb.id);
                const deptNode = KNOWLEDGE_GRAPH_NODES.find(
                  (n) => n.level === 'department' && n.kbId === kb.id
                );
                if (deptNode) setSelectedNodeId(deptNode.id);
              }}
              className={`rounded-lg px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                domainFilter === kb.id
                  ? 'bg-[#6668ED] text-white'
                  : 'bg-[#F4F5F8] text-slate-600 hover:text-slate-900'
              }`}
            >
              {kb.name}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive SVG Graph Viewport */}
      <div className="relative flex-1 min-h-[290px] overflow-hidden bg-[#FAFBFD]">
        {/* Subtle dot grid pattern background */}
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          className={`h-full w-full select-none ${
            draggingNodeId
              ? 'cursor-grabbing'
              : isPanning
              ? 'cursor-grabbing'
              : 'cursor-grab'
          }`}
        >
          <defs>
            <pattern
              id="tawa-graph-grid"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="1.5" cy="1.5" r="1" fill="#DFE3EC" />
            </pattern>
            <marker
              id="arrow-relation"
              viewBox="0 0 10 10"
              refX="18"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#7C6DF2" />
            </marker>
            <marker
              id="arrow-relation-dim"
              viewBox="0 0 10 10"
              refX="18"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#CBD5E1" />
            </marker>
          </defs>

          <rect width={VIEWBOX_W} height={VIEWBOX_H} fill="url(#tawa-graph-grid)" />

          <g
            transform={`translate(${pan.x + (VIEWBOX_W * (1 - zoom)) / 2}, ${
              pan.y + (VIEWBOX_H * (1 - zoom)) / 2
            }) scale(${zoom})`}
          >
            {/* 1. Render Edges */}
            {visibleEdges.map((edge) => {
              const srcNode = nodeMap.get(edge.source);
              const tgtNode = nodeMap.get(edge.target);
              if (!srcNode || !tgtNode) return null;

              const src = getNodePos(srcNode);
              const tgt = getNodePos(tgtNode);
              const { d, labelPos } = buildEdgePath(src, tgt, edge.kind);
              const isHighlighted = highlightedEdges.has(edge.id);
              const isDimmed = Boolean(activeFocusId) && !isHighlighted;

              if (edge.kind === 'hierarchy') {
                return (
                  <path
                    key={edge.id}
                    d={d}
                    fill="none"
                    stroke={isHighlighted ? tgtNode.color : '#CBD5E1'}
                    strokeWidth={isHighlighted ? 2 : 1.35}
                    strokeOpacity={isDimmed ? 0.24 : isHighlighted ? 0.92 : 0.7}
                  />
                );
              }

              return (
                <g key={edge.id} opacity={isDimmed ? 0.18 : 1}>
                  <path
                    d={d}
                    fill="none"
                    stroke={isHighlighted ? '#6668ED' : '#9CA3AF'}
                    strokeWidth={isHighlighted ? 2 : 1.3}
                    strokeDasharray="5 3.5"
                    markerEnd={
                      isHighlighted
                        ? 'url(#arrow-relation)'
                        : 'url(#arrow-relation-dim)'
                    }
                  />
                  {edge.label && (isHighlighted || domainFilter !== 'all') && (
                    <g transform={`translate(${labelPos.x}, ${labelPos.y})`}>
                      <rect
                        x={-edge.label.length * 5.2 - 6}
                        y={-9.5}
                        width={edge.label.length * 10.4 + 12}
                        height={19}
                        rx={5}
                        fill="#FFFFFF"
                        stroke={isHighlighted ? '#C7C9FB' : '#E5E7EB'}
                        strokeWidth={1}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="10"
                        fontWeight={isHighlighted ? 600 : 500}
                        fill={isHighlighted ? '#4F46E5' : '#64748B'}
                      >
                        {edge.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* 2. Render Nodes */}
            {visibleNodes.map((node) => {
              const pos = getNodePos(node);
              const isSelected = node.id === selectedNodeId;
              const isHighlighted = highlightedNodes.has(node.id);
              const isDimmed = Boolean(activeFocusId) && !isHighlighted;

              const isRoot = node.level === 'root';
              const isDept = node.level === 'department';

              const labelLen = node.label.length;
              const rectW = isRoot
                ? 124
                : isDept
                ? Math.max(92, labelLen * 13 + 22)
                : Math.max(84, labelLen * 11.2 + 20);
              const rectH = isRoot ? 34 : isDept ? 30 : 26;

              return (
                <g
                  key={node.id}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  opacity={isDimmed ? 0.26 : 1}
                  onPointerDown={(e) => handleNodePointerDown(e, node)}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedNodeId(node.id);
                  }}
                  className="cursor-pointer"
                >
                  {/* Selection halo */}
                  {isSelected && (
                    <rect
                      x={-rectW / 2 - 4}
                      y={-rectH / 2 - 4}
                      width={rectW + 8}
                      height={rectH + 8}
                      rx={isRoot ? 13 : isDept ? 11 : 9}
                      fill="none"
                      stroke={node.color}
                      strokeWidth={2}
                      strokeOpacity={0.38}
                    />
                  )}

                  {/* Node body */}
                  <rect
                    x={-rectW / 2}
                    y={-rectH / 2}
                    width={rectW}
                    height={rectH}
                    rx={isRoot ? 10 : isDept ? 8 : 7}
                    fill={
                      isRoot
                        ? '#4F46E5'
                        : isDept
                        ? node.color
                        : isSelected
                        ? '#FFFFFF'
                        : '#FFFFFF'
                    }
                    stroke={
                      isRoot || isDept
                        ? 'none'
                        : isSelected || isHighlighted
                        ? node.color
                        : '#DCE1EB'
                    }
                    strokeWidth={isSelected ? 1.8 : 1.2}
                    style={{
                      filter: isSelected
                        ? 'drop-shadow(0 4px 10px rgba(15, 23, 42, 0.12))'
                        : 'drop-shadow(0 1px 3px rgba(15, 23, 42, 0.05))',
                    }}
                  />

                  {/* Left accent dot strictly on concept nodes for domain color coding */}
                  {!isRoot && !isDept && (
                    <circle
                      cx={-rectW / 2 + 10}
                      cy={0}
                      r={3.2}
                      fill={node.color}
                    />
                  )}

                  <text
                    x={!isRoot && !isDept ? 4 : 0}
                    y={0.5}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={isRoot ? 12.5 : isDept ? 11.5 : 11}
                    fontWeight={isRoot || isDept || isSelected ? 600 : 500}
                    fill={isRoot || isDept ? '#FFFFFF' : '#1F2937'}
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Bottom-left Graph Legend (clean unboxed text) */}
        <div className="pointer-events-none absolute bottom-3 left-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-[#EAECEF] bg-white/92 px-3 py-1.5 text-[11px] text-slate-500 backdrop-blur-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-[1.5px] w-4 bg-slate-400" />
            层级归属
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0 w-4 border-t-[1.5px] border-dashed border-[#6668ED]" />
            跨部门关联
          </span>
          <span className="text-slate-400">· 可拖拽节点或滚轮缩放</span>
        </div>

        {/* Bottom-right Zoom & Reset Controls */}
        <div className="absolute right-3.5 bottom-3 flex items-center gap-1 rounded-lg border border-[#EAECEF] bg-white/95 p-1 shadow-xs">
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))
            }
            title="缩小"
            aria-label="缩小图谱"
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[38px] text-center font-mono text-[11px] text-slate-500 tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(1.85, Number((z + 0.15).toFixed(2))))
            }
            title="放大"
            aria-label="放大图谱"
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            title="重置画布视图"
            aria-label="重置画布视图"
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Selected Node Detail Inspector */}
      <div className="tawa-scroll max-h-[250px] shrink-0 overflow-y-auto border-t border-[#EFEFF4] bg-white px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-slate-400">
              <span>{levelBadgeLabel}</span>
              {selectedParent && (
                <>
                  <span aria-hidden="true">/</span>
                  <button
                    type="button"
                    onClick={() => setSelectedNodeId(selectedParent.id)}
                    className="text-slate-500 hover:text-[#6668ED] hover:underline cursor-pointer"
                  >
                    上级：{selectedParent.label}
                  </button>
                </>
              )}
              {selectedChildren.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    包含 {selectedChildren.length} 个子概念
                  </span>
                </>
              )}
            </div>
            <h3 className="mt-1 text-[15.5px] font-semibold text-slate-900">
              {selectedNode.label}
            </h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
              {selectedNode.description}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onAskAboutConcept({
                label: selectedNode.label,
                kbId: selectedNode.kbId,
                docIds: selectedNode.docIds,
                description: selectedNode.description,
              })
            }
            className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#6668ED] px-3.5 py-2 text-[12.5px] font-medium text-white transition-colors hover:bg-[#5456DB] cursor-pointer whitespace-nowrap"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>基于此概念提问</span>
          </button>
        </div>

        {/* Cross-Department Associative Links */}
        {selectedRelations.length > 0 && (
          <div className="mt-3 border-t border-[#F1F2F6] pt-2.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500">
              <Link2 className="h-3.5 w-3.5 text-[#6668ED]" />
              <span>跨部门业务关联</span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px]">
              {selectedRelations.map(({ edge, peer, direction }) =>
                peer ? (
                  <button
                    key={edge.id}
                    type="button"
                    onClick={() => {
                      if (domainFilter !== 'all' && peer.kbId && peer.kbId !== domainFilter) {
                        setDomainFilter('all');
                      }
                      setSelectedNodeId(peer.id);
                    }}
                    className="inline-flex items-center gap-1.5 text-slate-700 transition-colors hover:text-[#6668ED] cursor-pointer"
                  >
                    <span className="text-slate-400">
                      {direction === 'out' ? '→' : '←'} {edge.label}
                    </span>
                    <span className="font-medium underline decoration-slate-300 underline-offset-4 hover:decoration-[#6668ED]">
                      {peer.label}
                    </span>
                  </button>
                ) : null
              )}
            </div>
          </div>
        )}

        {/* Linked Knowledge Base Documents */}
        {linkedDocuments.length > 0 && (
          <div className="mt-3 border-t border-[#F1F2F6] pt-2.5">
            <div className="mb-1.5 text-[11.5px] font-medium text-slate-500">
              关联制度文档（{linkedDocuments.length}）
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {linkedDocuments.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => onPreviewDocument(doc)}
                  className="group flex items-start gap-2 rounded-lg border border-[#ECEEF2] bg-[#FAFBFD] px-2.5 py-2 text-left transition-colors hover:border-[#6668ED]/45 hover:bg-white cursor-pointer"
                >
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6668ED]" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12px] font-medium text-slate-800 group-hover:text-[#4F46E5]">
                      {doc.title}
                    </div>
                    <div className="truncate text-[11px] text-slate-400 tabular-nums">
                      {doc.kbName} · {doc.docCode}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
