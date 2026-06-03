import ReactFlow, { Background, Controls, MiniMap, type Edge, type Node } from "reactflow";

const flowNodes: Node[] = [
  { id: "supplier", position: { x: 0, y: 70 }, data: { label: "Fornecedor" }, type: "input" },
  { id: "receiving", position: { x: 190, y: 70 }, data: { label: "Recebimento" } },
  { id: "stock", position: { x: 390, y: 70 }, data: { label: "Almoxarifado" } },
  { id: "production", position: { x: 590, y: 70 }, data: { label: "Producao" } },
  { id: "shipping", position: { x: 790, y: 70 }, data: { label: "Expedicao" }, type: "output" },
];

const flowEdges: Edge[] = [
  { id: "e1", source: "supplier", target: "receiving", animated: true },
  { id: "e2", source: "receiving", target: "stock", animated: true },
  { id: "e3", source: "stock", target: "production", animated: true },
  { id: "e4", source: "production", target: "shipping", animated: true },
];

export function FlowViewer() {
  return (
    <div className="mt-5 h-[340px] overflow-hidden border border-[#252525] bg-[#101010]">
      <ReactFlow defaultEdges={flowEdges} defaultNodes={flowNodes} fitView nodesDraggable={false} proOptions={{ hideAttribution: true }}>
        <Background color="#252525" gap={22} />
        <MiniMap maskColor="rgba(13,13,13,0.7)" nodeColor="#6EA8FF" pannable={false} zoomable={false} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
