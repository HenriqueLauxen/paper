"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrushCleaning, Plus, Power, RotateCcw, Trash2, Upload } from "lucide-react";
import ReactFlow, {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  NodeResizer,
  Position,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeDragHandler,
  type NodeProps,
} from "reactflow";

import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import { cn } from "@/lib/utils/cn";

type FlowNodeData = {
  kind: BpmnKind;
  label: string;
  notes: string;
  disabled?: boolean;
  editable?: boolean;
  color: string;
};

type ConnectionKind = "association" | "message" | "sequence";

export type FlowSnapshot = {
  edges: Edge[];
  nodes: Node<FlowNodeData>[];
  title: string;
};

type BpmnKind =
  | "activity"
  | "association"
  | "end"
  | "event"
  | "exclusive"
  | "group"
  | "lane"
  | "message"
  | "parallel"
  | "pool"
  | "sequence"
  | "subprocess"
  | "text"
  | "timer";

const bpmnGroups: Array<{ items: Array<{ kind: BpmnKind; label: string }>; label: string }> = [
  {
    label: "Objetos de Fluxo",
    items: [
      { kind: "event", label: "Inicio" },
      { kind: "timer", label: "Intermediario" },
      { kind: "end", label: "Fim" },
      { kind: "activity", label: "Tarefa" },
      { kind: "subprocess", label: "SubProcesso" },
      { kind: "exclusive", label: "Decisao" },
      { kind: "parallel", label: "Paralelo" },
    ],
  },
  {
    label: "Objetos de conexao",
    items: [
      { kind: "sequence", label: "Fluxo de Sequencia" },
      { kind: "message", label: "Fluxo de Mensagem" },
      { kind: "association", label: "Associacão de Elementos" },
    ],
  },
  {
    label: "Swimlanes",
    items: [
      { kind: "pool", label: "Pools" },
      { kind: "lane", label: "Lanes" },
    ],
  },
  {
    label: "Artefatos",
    items: [
      { kind: "text", label: "Texto Explicativo" },
      { kind: "group", label: "Grupo" },
    ],
  },
];

const bpmnElements = bpmnGroups.flatMap((group) => group.items);
const nodeColors = ["#6EA8FF", "#A78BFA", "#34D399", "#FBBF24", "#FB7185", "#F472B6", "#94A3B8"];

const editableNodeKinds: BpmnKind[] = [
  "activity",
  "end",
  "event",
  "exclusive",
  "group",
  "lane",
  "parallel",
  "pool",
  "subprocess",
  "text",
  "timer",
];

const initialNodes: Node<FlowNodeData>[] = [
  { id: "start", position: { x: 0, y: 90 }, type: "paperBpmn", data: { color: "#34D399", label: "Inicio", kind: "event", notes: "" } },
  { id: "validate", position: { x: 190, y: 70 }, type: "paperBpmn", data: { color: "#6EA8FF", label: "Validar solicitacão", kind: "activity", notes: "" } },
  { id: "decision", position: { x: 420, y: 80 }, type: "paperBpmn", data: { color: "#A78BFA", label: "Aprovado?", kind: "exclusive", notes: "" } },
  { id: "execute", position: { x: 640, y: 70 }, type: "paperBpmn", data: { color: "#FBBF24", label: "Executar fluxo", kind: "activity", notes: "" } },
  { id: "finish", position: { x: 870, y: 90 }, type: "paperBpmn", data: { color: "#FB7185", label: "Fim", kind: "end", notes: "" } },
];

const initialEdges: Edge[] = [
  createPositionedEdge("e-start-validate", "start", "validate", initialNodes),
  createPositionedEdge("e-validate-decision", "validate", "decision", initialNodes),
  createPositionedEdge("e-decision-execute", "decision", "execute", initialNodes),
  createPositionedEdge("e-execute-finish", "execute", "finish", initialNodes),
];

const nodeTypes = { paperBpmn: PaperBpmnNode };

export function FlowViewer() {
  return <PaperFlowCanvas className="mt-5 h-[340px]" editable={false} />;
}

export function PaperFlowCanvas({
  className,
  editable,
  flowId = "preview",
  initialSnapshot,
  initialTitle = "Fluxo",
  onDraftChange,
  onPublish,
}: {
  className?: string;
  editable: boolean;
  flowId?: string;
  initialSnapshot?: FlowSnapshot | null;
  initialTitle?: string;
  onDraftChange?: (snapshot: FlowSnapshot) => void;
  onPublish?: (snapshot: FlowSnapshot) => void;
}) {
  const startingNodes = useMemo(
    () => initialNodes.map((node) => ({ ...node, data: { ...node.data, editable }, zIndex: node.data.kind === "pool" ? 0 : 1 })),
    [editable]
  );
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNodeData>(startingNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNodeId, setSelectedNodeId] = useState(initialNodes[1]?.id ?? "");
  const [connectionKind, setConnectionKind] = useState<ConnectionKind>("sequence");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [title, setTitle] = useState(initialTitle);
  const nodeCounterRef = useRef(initialNodes.length);
  const historyRef = useRef<FlowSnapshot[]>([]);
  const historyIndexRef = useRef(-1);
  const selectedNode = nodes.find((node) => node.id === selectedNodeId);
  const draftKey = `paper-flow-draft:${flowId}`;
  const publishedKey = `paper-flow-published:${flowId}`;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const saved = initialSnapshot ?? (editable ? readSnapshot(draftKey) ?? readSnapshot(publishedKey) : readSnapshot(publishedKey));
      if (saved) {
        setNodes(hydrateNodes(saved.nodes, editable));
        setEdges(saved.edges);
        setTitle(saved.title);
      }
      if (editable) {
        const snapshot = saved ?? { edges: initialEdges, nodes: startingNodes, title: initialTitle };
        historyRef.current = [normalizeSnapshot({ ...snapshot, nodes: hydrateNodes(snapshot.nodes, true) })];
        historyIndexRef.current = 0;
        setIsHydrated(true);
      }
    }, 0);

    return () => window.clearTimeout(timeout);
  }, [draftKey, editable, initialSnapshot, initialTitle, publishedKey, setEdges, setNodes, startingNodes]);

  useEffect(() => {
    if (!editable || !isHydrated) return;

    const timeout = window.setTimeout(() => {
      const snapshot = normalizeSnapshot({ edges, nodes, title });
      const current = historyRef.current[historyIndexRef.current];
      if (current && snapshotsMatch(current, snapshot)) return;

      historyRef.current = [...historyRef.current.slice(0, historyIndexRef.current + 1), snapshot];
      historyIndexRef.current = historyRef.current.length - 1;
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [edges, editable, isHydrated, nodes, title]);

  useEffect(() => {
    if (!editable || !isHydrated) return;

    const snapshot = { edges, nodes, title } satisfies FlowSnapshot;
    window.localStorage.setItem(draftKey, JSON.stringify(snapshot));
    onDraftChange?.(snapshot);
  }, [draftKey, edges, editable, isHydrated, nodes, onDraftChange, title]);

  const restoreHistory = useCallback(
    (index: number) => {
      const snapshot = historyRef.current[index];
      if (!snapshot) return;

      historyIndexRef.current = index;
      setNodes(hydrateNodes(snapshot.nodes, true));
      setEdges(snapshot.edges);
      setTitle(snapshot.title);
    },
    [setEdges, setNodes]
  );

  const undo = useCallback(() => {
    restoreHistory(historyIndexRef.current - 1);
  }, [restoreHistory]);

  const redo = useCallback(() => {
    restoreHistory(historyIndexRef.current + 1);
  }, [restoreHistory]);

  useEffect(() => {
    if (!editable) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const modifierPressed = event.ctrlKey || event.metaKey;

      if (modifierPressed && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }

      if (modifierPressed && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
        return;
      }

      if (event.key === "Delete" && !isTypingTarget(event.target)) {
        setNodes((current) => current.filter((node) => !node.selected));
        setEdges((current) => {
          const selectedIds = new Set(nodes.filter((node) => node.selected).map((node) => node.id));
          return current.filter((edge) => !selectedIds.has(edge.source) && !selectedIds.has(edge.target));
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editable, nodes, redo, setEdges, setNodes, undo]);

  const onConnect = useCallback(
    (connection: Connection) =>
      setEdges((current) =>
        addEdge(
          {
            ...connection,
            animated: connectionKind === "sequence",
            markerEnd: { color: "#6EA8FF", type: MarkerType.ArrowClosed },
            style:
              connectionKind === "message"
                ? { strokeDasharray: "7 5" }
                : connectionKind === "association"
                  ? { strokeDasharray: "2 5" }
                  : undefined,
          },
          current
        )
      ),
    [connectionKind, setEdges]
  );

  const addNode = (kind: BpmnKind) => {
    const element = bpmnElements.find((item) => item.kind === kind);
    const isConnection = kind === "sequence" || kind === "message" || kind === "association";

    if (isConnection) {
      setConnectionKind(kind);
      setIsMenuOpen(false);
      return;
    }

    nodeCounterRef.current += 1;
    const id = `${kind}-${nodeCounterRef.current}`;

    setNodes((current) => [
      ...current,
      {
        id,
        position: { x: 120 + current.length * 34, y: 160 + current.length * 12 },
        style: kind === "pool" ? { height: 220, width: 420 } : undefined,
        type: "paperBpmn",
        zIndex: kind === "pool" ? 0 : 1,
        data: {
          color: nodeColors[current.length % nodeColors.length],
          editable,
          label: element?.label ?? "Node",
          kind,
          notes: "",
        },
      },
    ]);
    setSelectedNodeId(id);
    setIsMenuOpen(false);
  };

  const updateSelectedNode = (data: Partial<FlowNodeData>) => {
    if (!selectedNode) return;

    setNodes((current) =>
      current.map((node) =>
        node.id === selectedNode.id ? { ...node, data: { ...node.data, ...data } } : node
      )
    );
  };

  const onNodeDragStop = useCallback<NodeDragHandler>(
    (_, movedNode) => {
      setEdges((current) =>
        current.map((edge) =>
          edge.source === movedNode.id || edge.target === movedNode.id
            ? positionEdge(edge, nodes.map((node) => (node.id === movedNode.id ? movedNode : node)))
            : edge
        )
      );
    },
    [nodes, setEdges]
  );

  const publish = () => {
    const snapshot = { edges, nodes, title } satisfies FlowSnapshot;
    window.localStorage.setItem(publishedKey, JSON.stringify(snapshot));
    onPublish?.(snapshot);
  };

  const discard = () => {
    const published = readSnapshot(publishedKey) ?? { edges: initialEdges, nodes: startingNodes, title: initialTitle };

    setNodes(hydrateNodes(published.nodes, true));
    setEdges(published.edges);
    setTitle(published.title);
  };

  const organize = () => {
    const organizedNodes = organizeNodes(nodes, edges);
    setNodes(organizedNodes);
    setEdges((current) => current.map((edge) => positionEdge(edge, organizedNodes)));
  };

  return (
    <div className={cn("flow-canvas grid overflow-hidden rounded-md border border-[#252525] bg-[#050505]", editable && "grid-rows-[48px_1fr] lg:grid-cols-[1fr_280px]", className)}>
      {editable ? (
        <header className="col-span-full flex h-12 items-center justify-between border-b border-[#252525] bg-[#0B0B0B] px-4">
          <input
            aria-label="Nome do fluxo"
            className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-white outline-none placeholder:text-[#666]"
            onChange={(event) => setTitle(event.target.value)}
            value={title}
          />
          <div className="flex items-center gap-1.5">
            <span className="mr-2 hidden text-[11px] text-[#666] sm:inline">Rascunho salvo automaticamente</span>
            <Button aria-label="Organizar nodes" onClick={organize} size="icon" title="Organizar nodes" variant="ghost">
              <BrushCleaning className="size-3.5" />
            </Button>
            <Button onClick={discard} size="sm" variant="ghost"><RotateCcw className="size-3.5" />Descartar</Button>
            <Button onClick={publish} size="sm"><Upload className="size-3.5" />Publicar</Button>
          </div>
        </header>
      ) : null}
      <div className="relative h-full min-h-0">
        <ReactFlow
          defaultViewport={{ x: 80, y: 80, zoom: 0.9 }}
          edges={edges}
          elevateNodesOnSelect={false}
          fitView={!editable}
          nodeTypes={nodeTypes}
          nodes={nodes}
          nodesConnectable={editable}
          nodesDraggable={editable}
          onConnect={editable ? onConnect : undefined}
          onEdgesChange={editable ? onEdgesChange : undefined}
          onNodeClick={(_, node) => setSelectedNodeId(node.id)}
          onNodeDragStop={editable ? onNodeDragStop : undefined}
          onNodesChange={editable ? onNodesChange : undefined}
          panOnDrag={editable}
          panOnScroll={editable}
          selectionKeyCode="Alt"
          selectionOnDrag={editable}
          zoomOnPinch
          zoomOnScroll={editable}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#2A2A2A" gap={22} size={1} />
          <MiniMap maskColor="rgba(5,5,5,0.78)" nodeColor="#D7D7D7" pannable={false} zoomable={false} />
          <Controls showInteractive={false} />
        </ReactFlow>
        {editable ? (
          <div className="absolute right-4 top-4 z-10">
            {isMenuOpen ? (
              <div className="mb-2 max-h-[420px] w-72 overflow-auto rounded-md border border-[#252525] bg-[#141414] p-2 shadow-2xl shadow-black/60">
                <p className="px-2 py-1 text-[12px] font-medium text-white">BPMn</p>
                {bpmnGroups.map((group) => (
                  <div className="mt-2" key={group.label}>
                    <p className="px-2 py-1 text-[11px] text-[#666]">{group.label}</p>
                    <div className="space-y-px">
                      {group.items.map((item) => (
                        <button
                          className={cn(
                            "flex h-7 w-full items-center rounded-md px-2 text-left text-[12px] text-[#B7B7B7] transition-colors hover:bg-[#242424] hover:text-white",
                            connectionKind === item.kind && "bg-[#242424] text-white"
                          )}
                          key={item.kind}
                          onClick={() => addNode(item.kind)}
                          type="button"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
            <Button
              aria-label="Criar elemento"
              className="size-9 bg-[#121212] text-xl leading-none shadow-lg shadow-black/40"
              onClick={() => setIsMenuOpen((current) => !current)}
              size="icon"
              variant="create"
            >
              <Plus className="size-4" />
            </Button>
          </div>
        ) : null}
      </div>

      {editable ? (
        <aside className="border-t border-[#252525] bg-[#0B0B0B] p-3 lg:border-l lg:border-t-0">
          <p className="text-[11px] text-[#666]">Node</p>
          {selectedNode ? (
            <div className="mt-3 space-y-3">
              <label className="block text-[12px] text-[#8A8A8A]">
                Titulo
                <input
                  className="mt-1 h-8 w-full rounded-md border border-[#252525] bg-[#050505] px-2 text-[13px] text-white outline-none focus:border-[#3A3A3A]"
                  onChange={(event) => updateSelectedNode({ label: event.target.value })}
                  value={selectedNode.data.label}
                />
              </label>
              <label className="block text-[12px] text-[#8A8A8A]">
                Tipo
                <Dropdown
                  className="mt-1 h-8 bg-[#050505] px-2"
                  onValueChange={(kind) => updateSelectedNode({ kind: kind as BpmnKind })}
                  options={editableNodeKinds.map((kind) => ({
                    label: bpmnElements.find((item) => item.kind === kind)?.label ?? kind,
                    value: kind,
                  }))}
                  value={selectedNode.data.kind}
                />
              </label>
              <div>
                <p className="text-[12px] text-[#8A8A8A]">Cor</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {nodeColors.map((color) => (
                    <button
                      aria-label={`Usar cor ${color}`}
                      className={cn(
                        "size-6 rounded-full border-2 border-transparent transition-transform hover:scale-110",
                        selectedNode.data.color === color && "border-white"
                      )}
                      key={color}
                      onClick={() => updateSelectedNode({ color })}
                      style={{ backgroundColor: color }}
                      type="button"
                    />
                  ))}
                </div>
              </div>
              <label className="block text-[12px] text-[#8A8A8A]">
                Anotacoes
                <textarea
                  className="mt-1 min-h-28 w-full resize-y rounded-md border border-[#252525] bg-[#050505] p-2 text-[13px] leading-5 text-white outline-none focus:border-[#3A3A3A]"
                  onChange={(event) => updateSelectedNode({ notes: event.target.value })}
                  placeholder="Notas internas deste node"
                  value={selectedNode.data.notes}
                />
              </label>
            </div>
          ) : (
            <p className="mt-3 text-[12px] text-[#8A8A8A]">Selecione um node para editar.</p>
          )}
        </aside>
      ) : null}
    </div>
  );
}

function PaperBpmnNode({ data, id, selected, xPos, yPos }: NodeProps<FlowNodeData>) {
  const { getEdges, getNodes, setEdges, setNodes } = useReactFlow<FlowNodeData>();
  const [isNextMenuOpen, setIsNextMenuOpen] = useState(false);
  const nextNodeCounterRef = useRef(0);
  const isGateway = data.kind === "exclusive" || data.kind === "parallel";
  const isEvent = data.kind === "event" || data.kind === "end" || data.kind === "timer";
  const isTerminal = data.kind === "event" || data.kind === "end";
  const isPool = data.kind === "pool";
  const hasNextNode = getEdges().some((edge) => edge.source === id);

  const deleteNode = () => {
    setNodes((current) => current.filter((node) => node.id !== id));
    setEdges((current) => current.filter((edge) => edge.source !== id && edge.target !== id));
  };

  const toggleDisabled = () => {
    setNodes((current) =>
      current.map((node) =>
        node.id === id ? { ...node, data: { ...node.data, disabled: !node.data.disabled } } : node
      )
    );
  };

  const addNextNode = (kind: BpmnKind) => {
    const currentNodes = getNodes();
    const element = bpmnElements.find((item) => item.kind === kind);
    nextNodeCounterRef.current += 1;
    const nextNode: Node<FlowNodeData> = {
      id: `${kind}-next-${currentNodes.length}-${nextNodeCounterRef.current}`,
      position: { x: xPos + 210, y: yPos },
      type: "paperBpmn",
      zIndex: 1,
      data: {
        color: nodeColors[currentNodes.length % nodeColors.length],
        editable: true,
        kind,
        label: element?.label ?? "Node",
        notes: "",
      },
    };

    setNodes([...currentNodes, nextNode]);
    setEdges((current) => [
      ...current,
      {
        animated: true,
        id: `e-${id}-${nextNode.id}`,
        markerEnd: { color: "#6EA8FF", type: MarkerType.ArrowClosed },
        source: id,
        sourceHandle: "source-right",
        target: nextNode.id,
        targetHandle: "target-left",
      },
    ]);
    setIsNextMenuOpen(false);
  };

  return (
    <div
      className={cn(
        "group relative flex min-h-11 min-w-28 items-center justify-center border border-[#3A3A3A] px-3 py-2 text-center text-[12px] font-medium text-white",
        isGateway && "size-20 min-h-0 min-w-0 rotate-45 rounded-[4px] px-1",
        isEvent && "min-w-16 rounded-full",
        data.kind === "event" && "size-12 min-h-0 min-w-0 border-emerald-400 bg-emerald-500",
        data.kind === "end" && "size-12 min-h-0 min-w-0 border-red-400 bg-red-500",
        isPool && "h-full w-full min-w-80 items-start justify-start border-dashed px-4 py-3 text-[#8A8A8A]",
        (data.kind === "subprocess" || data.kind === "text") && "rounded-md border-[#6EA8FF]/60",
        data.disabled && "opacity-40",
        selected && "border-[#6EA8FF]"
      )}
      style={{
        backgroundColor: isTerminal ? data.color : isPool ? `${data.color}12` : "transparent",
        borderColor: data.color,
        boxShadow: selected ? `0 0 0 2px ${data.color}55` : undefined,
      }}
    >
      {isPool ? <NodeResizer color={data.color} isVisible={selected && data.editable} minHeight={160} minWidth={280} /> : null}
      <NodeHandles editable={Boolean(data.editable)} />
      {!isTerminal ? <span className={cn("max-w-36 truncate", isGateway && "-rotate-45")}>{data.label}</span> : null}
      {data.editable ? (
        <div className={cn("node-actions nodrag nopan absolute -top-9 right-0 flex items-center gap-1", isGateway && "-rotate-45")}>
          <button
            aria-label={data.disabled ? "Ativar node" : "Desativar node"}
            className="grid size-7 place-items-center rounded-md border border-[#303030] bg-[#181818] text-[#8A8A8A] shadow-lg transition-colors hover:text-white"
            onClick={toggleDisabled}
            type="button"
          >
            <Power className="size-3.5" />
          </button>
          <button
            aria-label="Deletar node"
            className="grid size-7 place-items-center rounded-md border border-red-400/30 bg-[#181818] text-red-300 shadow-lg transition-colors hover:bg-red-500/10 hover:text-red-200"
            onClick={deleteNode}
            type="button"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ) : null}
      {data.editable && !isPool && data.kind !== "end" && !hasNextNode ? (
        <div className={cn("nodrag nopan absolute left-full top-1/2 ml-2 flex -translate-y-1/2 items-center", isGateway && "-rotate-45")}>
          <span className="h-px w-7 bg-[#6EA8FF]" />
          <button
            aria-label="Adicionar proximo node"
            className="grid size-7 place-items-center rounded-full border border-[#6EA8FF] bg-[#101A24] text-[#9CC5FF] transition-colors hover:bg-[#18304A] hover:text-white"
            onClick={() => setIsNextMenuOpen(true)}
            type="button"
          >
            <Plus className="size-4" />
          </button>
        </div>
      ) : null}
      {isNextMenuOpen ? (
        <div className={cn("nodrag nopan absolute left-full top-1/2 z-50 ml-12 w-52 -translate-y-1/2 rounded-md border border-[#303030] bg-[#181818] p-2 shadow-2xl shadow-black/60", isGateway && "-rotate-45")}>
          <p className="px-2 pb-2 text-[11px] text-[#777]">Adicionar proximo node</p>
          {editableNodeKinds.filter((kind) => kind !== "pool" && kind !== "event").map((kind) => (
            <button
              className="flex h-7 w-full items-center rounded-md px-2 text-left text-[12px] text-[#B7B7B7] transition-colors hover:bg-[#242424] hover:text-white"
              key={kind}
              onClick={() => addNextNode(kind)}
              type="button"
            >
              {bpmnElements.find((item) => item.kind === kind)?.label ?? kind}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function NodeHandles({ editable }: { editable: boolean }) {
  const className = editable ? undefined : "viewer-handle";

  return (
    <>
      <Handle className={className} id="target-left" position={Position.Left} type="target" />
      <Handle className={className} id="source-left" position={Position.Left} type="source" />
      <Handle className={className} id="target-right" position={Position.Right} type="target" />
      <Handle className={className} id="source-right" position={Position.Right} type="source" />
      <Handle className={className} id="target-top" position={Position.Top} type="target" />
      <Handle className={className} id="source-top" position={Position.Top} type="source" />
      <Handle className={className} id="target-bottom" position={Position.Bottom} type="target" />
      <Handle className={className} id="source-bottom" position={Position.Bottom} type="source" />
    </>
  );
}

function readSnapshot(key: string) {
  const value = window.localStorage.getItem(key);
  if (!value) return null;

  try {
    return JSON.parse(value) as FlowSnapshot;
  } catch {
    return null;
  }
}

function hydrateNodes(nodes: Node<FlowNodeData>[], editable: boolean) {
  return nodes.map((node, index) => ({
    ...node,
    data: { ...node.data, color: node.data.color ?? nodeColors[index % nodeColors.length], editable },
    zIndex: node.data.kind === "pool" ? 0 : 1,
  }));
}

function normalizeSnapshot(snapshot: FlowSnapshot): FlowSnapshot {
  return {
    edges: snapshot.edges.map(({ selected: _selected, ...edge }) => edge),
    nodes: snapshot.nodes.map(({ dragging: _dragging, height: _height, selected: _selected, width: _width, ...node }) => node),
    title: snapshot.title,
  };
}

function snapshotsMatch(left: FlowSnapshot, right: FlowSnapshot) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function organizeNodes(nodes: Node<FlowNodeData>[], edges: Edge[]) {
  const flowNodes = nodes.filter((node) => node.data.kind !== "pool");
  const flowNodeIds = new Set(flowNodes.map((node) => node.id));
  const incomingCount = new Map(flowNodes.map((node) => [node.id, 0]));
  const nextByNode = new Map<string, string[]>();

  edges.forEach((edge) => {
    if (!flowNodeIds.has(edge.source) || !flowNodeIds.has(edge.target)) return;
    incomingCount.set(edge.target, (incomingCount.get(edge.target) ?? 0) + 1);
    nextByNode.set(edge.source, [...(nextByNode.get(edge.source) ?? []), edge.target]);
  });

  const levels = new Map<string, number>();
  const queue = flowNodes.filter((node) => incomingCount.get(node.id) === 0).map((node) => node.id);

  queue.forEach((id) => levels.set(id, 0));
  while (queue.length > 0) {
    const id = queue.shift();
    if (!id) continue;

    for (const nextId of nextByNode.get(id) ?? []) {
      levels.set(nextId, Math.max(levels.get(nextId) ?? 0, (levels.get(id) ?? 0) + 1));
      incomingCount.set(nextId, (incomingCount.get(nextId) ?? 1) - 1);
      if (incomingCount.get(nextId) === 0) queue.push(nextId);
    }
  }

  let fallbackLevel = Math.max(0, ...levels.values()) + 1;
  flowNodes.forEach((node) => {
    if (!levels.has(node.id)) levels.set(node.id, fallbackLevel++);
  });

  const nodesByLevel = new Map<number, Node<FlowNodeData>[]>();
  flowNodes.forEach((node) => {
    const level = levels.get(node.id) ?? 0;
    nodesByLevel.set(level, [...(nodesByLevel.get(level) ?? []), node]);
  });

  const positions = new Map<string, { x: number; y: number }>();
  nodesByLevel.forEach((levelNodes, level) => {
    const totalHeight = (levelNodes.length - 1) * 150;
    const startY = Math.max(80, 240 - totalHeight / 2);
    levelNodes.forEach((node, index) => {
      positions.set(node.id, { x: 80 + level * 230, y: startY + index * 150 });
    });
  });

  return nodes.map((node) => ({
    ...node,
    position: positions.get(node.id) ?? node.position,
  }));
}

function isTypingTarget(target: EventTarget | null) {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
}

function createPositionedEdge(id: string, source: string, target: string, nodes: Node<FlowNodeData>[]) {
  return positionEdge({ animated: true, id, source, target }, nodes);
}

function positionEdge(edge: Edge, nodes: Node<FlowNodeData>[]) {
  const source = nodes.find((node) => node.id === edge.source);
  const target = nodes.find((node) => node.id === edge.target);
  if (!source || !target) return edge;

  const deltaX = target.position.x - source.position.x;
  const deltaY = target.position.y - source.position.y;
  const isHorizontal = Math.abs(deltaX) >= Math.abs(deltaY);
  const sourceSide = isHorizontal ? (deltaX >= 0 ? "right" : "left") : deltaY >= 0 ? "bottom" : "top";
  const targetSide = isHorizontal ? (deltaX >= 0 ? "left" : "right") : deltaY >= 0 ? "top" : "bottom";

  return {
    ...edge,
    sourceHandle: `source-${sourceSide}`,
    targetHandle: `target-${targetSide}`,
  };
}
