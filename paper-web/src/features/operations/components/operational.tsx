"use client";

import { useEffect, useState } from "react";

import type { OperationalPage, SidebarState } from "@/constants/navigation";
import type { PaperDocument } from "@/features/documents/types/document.types";
import { FullscreenFilePreview } from "@/features/operations/components/fullscreen-file-preview";
import { OperationalFilesView } from "@/features/operations/components/operational-files";
import { OperationalFlowDetail, OperationalFlowsList } from "@/features/operations/components/operational-flows";
import { initialOperationalFlows, readStoredOperationalFlows } from "@/features/operations/data/flows";
import type { FileEntry, OperationalFlow } from "@/features/operations/types";

const pageLabels: Record<string, string> = {
  bpmn: "BPMN",
  files: "Arquivos",
  flows: "Fluxos",
  incidents: "Incidentes",
  search: "Busca",
  settings: "Configuracoes",
  users: "Usuarios",
};

export function OperationalView({ documents, page, sidebarState }: { documents: PaperDocument[]; page: OperationalPage; sidebarState: SidebarState }) {
  const [activeFile, setActiveFile] = useState<FileEntry | null>(null);
  const [activeFlow, setActiveFlow] = useState<OperationalFlow | null>(null);
  const [flowMode, setFlowMode] = useState<"view" | "edit">("edit");
  const [storedFlows, setStoredFlows] = useState<OperationalFlow[]>([]);
  const title = pageLabels[page] ?? page;
  const fileEntries = documents.flatMap((document) =>
    (document.files ?? []).map((file) => ({
      author: document.author,
      documentTitle: document.title,
      file,
      updatedAt: document.updatedAt,
    }))
  );

  useEffect(() => {
    const refresh = () => setStoredFlows(readStoredOperationalFlows());
    refresh();
    window.addEventListener("paper-flows-updated", refresh);
    return () => window.removeEventListener("paper-flows-updated", refresh);
  }, [page]);

  return (
    <>
      {!activeFlow ? (
        <section>
          <h1 className="text-[26px] font-semibold tracking-normal">{title}</h1>
        </section>
      ) : null}

      {page === "files" ? <OperationalFilesView entries={fileEntries} onPreview={setActiveFile} /> : null}
      {page === "flows" ? (
        activeFlow ? (
          <OperationalFlowDetail flow={activeFlow} mode={flowMode} onBack={() => setActiveFlow(null)} onModeChange={setFlowMode} sidebarState={sidebarState} />
        ) : (
          <OperationalFlowsList flows={[...initialOperationalFlows, ...storedFlows]} onOpen={(flow) => { setActiveFlow(flow); setFlowMode("edit"); }} />
        )
      ) : null}
      {activeFile ? <FullscreenFilePreview entry={activeFile} onClose={() => setActiveFile(null)} /> : null}
    </>
  );
}
