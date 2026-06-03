"use client";

import { useCallback, useRef, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from "reactflow";

import { cn } from "@/lib/utils/cn";

type FlowNodeData = {
  kind: BpmnKind;
  label: string;
  notes: string;
};

type ConnectionKind = "association" | "message" | "sequence";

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
      { kind: "association", label: "Associacao de Elementos" },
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
  { id: "start", position: { x: 0, y: 90 }, type: "paperBpmn", data: { label: "Inicio", kind: "event", notes: "" } },
  { id: "validate", position: { x: 190, y: 70 }, type: "paperBpmn", data: { label: "Validar solicitacao", kind: "activity", notes: "" } },
  { id: "decision", position: { x: 420, y: 80 }, type: "paperBpmn", data: { label: "Aprovado?", kind: "exclusive", notes: "" } },
  { id: "execute", position: { x: 640, y: 70 }, type: "paperBpmn", data: { label: "Executar fluxo", kind: "activity", notes: "" } },
  { id: "finish", position: { x: 870, y: 90 }, type: "paperBpmn", data: { label: "Fim", kind: "end", notes: "" } },
];

const initialEdges: Edge[] = [
  { id: "e-start-validate", source: "start", target: "validate", animated: true },
  { id: "e-validate-decision", source: "validate", target: "decision", animated: true },
  { id: "e-decision-execute", source: "decision", target: "execute", animated: true },
  { id: "e-execute-finish", source: "execute", target: "finish", animated: true },
];

const nodeTypes = { paperBpmn: PaperBpmnNode };

export function FlowViewer() {
  return <PaperFlowCanvas className="mt-5 h-[340px]" editable={false} />;
}

export function PaperFlowCanvas({
  className,
  editable,
}: {
  className?: string;
  editable: boolean;
}) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNodeId, setSelectedNodeId] = useState(initialNodes[1]?.id ?? "");
  const [connectionKind, setConnectionKind] = useState<ConnectionKind>("sequence");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const nodeCounterRef = useRef(initialNodes.length);
  const selectedNode = nodes.find((node) => node.id === selectedNodeId);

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
        type: "paperBpmn",
        data: { label: element?.label ?? "Node", kind, notes: "" },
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

  return (
    <div className={cn("grid overflow-hidden rounded-md border border-[#252525] bg-[#050505]", editable && "lg:grid-cols-[1fr_280px]", className)}>
      <div className="relative h-full min-h-0">
        <ReactFlow
          defaultViewport={{ x: 80, y: 80, zoom: 0.9 }}
          edges={edges}
          fitView={!editable}
          nodeTypes={nodeTypes}
          nodes={nodes}
          nodesConnectable={editable}
          nodesDraggable={editable}
          onConnect={editable ? onConnect : undefined}
          onEdgesChange={editable ? onEdgesChange : undefined}
          onNodeClick={(_, node) => setSelectedNodeId(node.id)}
          onNodesChange={editable ? onNodesChange : undefined}
          panActivationKeyCode="Control"
          panOnDrag={false}
          panOnScroll={editable}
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
          <div className="absolute bottom-4 left-4 z-10">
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
            <button
              aria-label="Adicionar elemento"
              className="grid size-9 place-items-center rounded-md border border-[#D7D7D7] bg-white text-xl leading-none text-[#111] shadow-lg shadow-black/40 transition-colors hover:bg-[#E5E5E5]"
              onClick={() => setIsMenuOpen((current) => !current)}
              type="button"
            >
              +
            </button>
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
                <select
                  className="mt-1 h-8 w-full rounded-md border border-[#252525] bg-[#050505] px-2 text-[13px] text-white outline-none focus:border-[#3A3A3A]"
                  onChange={(event) => updateSelectedNode({ kind: event.target.value as BpmnKind })}
                  value={selectedNode.data.kind}
                >
                  {editableNodeKinds.map((kind) => {
                    const element = bpmnElements.find((item) => item.kind === kind);

                    return (
                    <option key={kind} value={kind}>
                      {element?.label ?? kind}
                    </option>
                    );
                  })}
                </select>
              </label>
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

function PaperBpmnNode({ data, selected }: NodeProps<FlowNodeData>) {
  const isGateway = data.kind === "exclusive" || data.kind === "parallel";
  const isEvent = data.kind === "event" || data.kind === "end" || data.kind === "timer";

  return (
    <div
      className={cn(
        "relative flex min-h-11 min-w-28 items-center justify-center border border-[#3A3A3A] bg-[#111] px-3 py-2 text-center text-[12px] font-medium text-white shadow-lg shadow-black/40",
        isGateway && "size-20 min-h-0 min-w-0 rotate-45 rounded-[4px] px-1",
        isEvent && "min-w-16 rounded-full",
        (data.kind === "subprocess" || data.kind === "text") && "rounded-md border-[#6EA8FF]/60",
        selected && "border-[#6EA8FF]"
      )}
    >
      <Handle className="!size-2 !cursor-crosshair !border-[#050505] !bg-[#D7D7D7]" position={Position.Left} type="target" />
      <span className={cn("max-w-36 truncate", isGateway && "-rotate-45")}>{data.label}</span>
      <Handle className="!size-2 !cursor-crosshair !border-[#050505] !bg-[#D7D7D7]" position={Position.Right} type="source" />
    </div>
  );
}
