"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { OperationalPage, SidebarState } from "@/constants/navigation";
import type { PaperDocument } from "@/features/documents/types/document.types";
import type { FlowSnapshot } from "@/features/flows/components/flow-viewer";
import { FullscreenFilePreview } from "@/features/operations/components/fullscreen-file-preview";
import { OperationalFilesView } from "@/features/operations/components/operational-files";
import { OperationalFlowDetail, OperationalFlowsList } from "@/features/operations/components/operational-flows";
import type { FileEntry } from "@/features/operations/types";
import {
  createWorkflow,
  listWorkflowFiles,
  listWorkflows,
  updateWorkflow,
  uploadWorkflowFile,
} from "@/features/workflows/api/workflows.api";
import type { Workflow, WorkflowFile } from "@/features/workflows/types";

const pageLabels: Record<string, string> = {
  bpmn: "BPMN",
  files: "Arquivos",
  flows: "Workflows",
  incidents: "Incidentes",
  search: "Busca",
  settings: "Configuracoes",
  users: "Usuarios",
};

export function OperationalView({ documents, page, sidebarState }: { documents: PaperDocument[]; page: OperationalPage; sidebarState: SidebarState }) {
  const [activeFile, setActiveFile] = useState<FileEntry | null>(null);
  const [activeFlow, setActiveFlow] = useState<Workflow | null>(null);
  const [flowMode, setFlowMode] = useState<"view" | "edit">("edit");
  const [flows, setFlows] = useState<Workflow[]>([]);
  const [workflowFiles, setWorkflowFiles] = useState<WorkflowFile[]>([]);
  const [isLoadingFlows, setIsLoadingFlows] = useState(false);
  const [flowError, setFlowError] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const title = pageLabels[page] ?? page;
  const fileEntries = documents.flatMap((document) =>
    (document.files ?? []).map((file) => ({
      author: document.author,
      documentTitle: document.title,
      file,
      updatedAt: document.updatedAt,
    }))
  );

  const debouncedDraftSave = useMemo(() => debounce((flowId: string, snapshot: FlowSnapshot) => {
    void updateWorkflow(flowId, { snapshot, title: snapshot.title }).catch(() => setFlowError("Nao foi possivel salvar o rascunho."));
  }, 900), []);

  const refreshWorkflows = useCallback(async () => {
    if (page !== "flows") return;

    setIsLoadingFlows(true);
    setFlowError("");
    try {
      setFlows(await listWorkflows());
    } catch (caught) {
      setFlowError(caught instanceof Error ? caught.message : "Nao foi possivel carregar workflows.");
    } finally {
      setIsLoadingFlows(false);
    }
  }, [page]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void refreshWorkflows(), 0);
    return () => window.clearTimeout(timeout);
  }, [refreshWorkflows]);

  useEffect(() => () => debouncedDraftSave.cancel(), [debouncedDraftSave]);

  async function openWorkflow(flow: Workflow) {
    setActiveFlow(flow);
    setFlowMode("edit");
    setFlowError("");
    try {
      setWorkflowFiles(await listWorkflowFiles(flow.id));
    } catch {
      setWorkflowFiles([]);
    }
  }

  async function handleCreateWorkflow(input: { description: string; tags: string[]; title: string }) {
    setFlowError("");
    try {
      const created = await createWorkflow(input);
      setFlows((current) => [created, ...current]);
      setIsCreateOpen(false);
      await openWorkflow(created);
    } catch (caught) {
      setFlowError(caught instanceof Error ? caught.message : "Nao foi possivel criar workflow.");
    }
  }

  function handleDraftChange(snapshot: FlowSnapshot) {
    if (!activeFlow) return;
    setActiveFlow((current) => current ? { ...current, snapshot, title: snapshot.title } : current);
    debouncedDraftSave(activeFlow.id, snapshot);
  }

  async function handlePublish(snapshot: FlowSnapshot) {
    if (!activeFlow) return;
    setFlowError("");
    try {
      const updated = await updateWorkflow(activeFlow.id, { snapshot, status: "published", title: snapshot.title });
      setActiveFlow(updated);
      setFlows((current) => current.map((flow) => flow.id === updated.id ? updated : flow));
    } catch (caught) {
      setFlowError(caught instanceof Error ? caught.message : "Nao foi possivel publicar workflow.");
    }
  }

  async function handleUploadFiles(files: FileList) {
    if (!activeFlow) return;
    setFlowError("");
    try {
      const uploaded = await Promise.all(Array.from(files).map((file) => uploadWorkflowFile(activeFlow.id, file)));
      setWorkflowFiles((current) => [...uploaded, ...current]);
    } catch (caught) {
      setFlowError(caught instanceof Error ? caught.message : "Nao foi possivel enviar arquivo.");
    }
  }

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
          <>
            {flowError ? <p className="mb-3 rounded-md border border-red-400/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-200">{flowError}</p> : null}
            <OperationalFlowDetail
              files={workflowFiles}
              flow={activeFlow}
              mode={flowMode}
              onBack={() => { setActiveFlow(null); void refreshWorkflows(); }}
              onDraftChange={handleDraftChange}
              onModeChange={setFlowMode}
              onPublish={handlePublish}
              onUploadFiles={handleUploadFiles}
              sidebarState={sidebarState}
            />
          </>
        ) : (
          <OperationalFlowsList
            error={flowError}
            flows={flows}
            isLoading={isLoadingFlows}
            onCreate={() => setIsCreateOpen(true)}
            onOpen={(flow) => void openWorkflow(flow)}
          />
        )
      ) : null}
      {isCreateOpen ? <CreateWorkflowModal onClose={() => setIsCreateOpen(false)} onCreate={(input) => void handleCreateWorkflow(input)} /> : null}
      {activeFile ? <FullscreenFilePreview entry={activeFile} onClose={() => setActiveFile(null)} /> : null}
    </>
  );
}

function CreateWorkflowModal({ onClose, onCreate }: { onClose: () => void; onCreate: (input: { description: string; tags: string[]; title: string }) => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    onCreate({
      description: description.trim(),
      tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      title: title.trim(),
    });
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 px-4 py-6" onMouseDown={onClose}>
      <form className="w-full max-w-md rounded-md border border-[#2D2D2D] bg-[#141414] p-4 shadow-2xl" onMouseDown={(event) => event.stopPropagation()} onSubmit={handleSubmit}>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-[15px] font-medium text-white">Novo workflow</h2><button className="text-[#777] hover:text-white" onClick={onClose} type="button"><X className="size-4" /></button></div>
        <label className="block text-[12px] text-[#B7B7B7]">Nome<input autoFocus className="mt-2 h-9 w-full rounded-md border border-[#2D2D2D] bg-[#101010] px-3 text-[13px] text-white outline-none focus:border-[#555]" maxLength={120} onChange={(event) => setTitle(event.target.value)} value={title} /></label>
        <label className="mt-4 block text-[12px] text-[#B7B7B7]">Descricao<textarea className="mt-2 min-h-28 w-full resize-y rounded-md border border-[#2D2D2D] bg-[#101010] px-3 py-2 text-[13px] leading-6 text-white outline-none focus:border-[#555]" maxLength={600} onChange={(event) => setDescription(event.target.value)} value={description} /></label>
        <label className="mt-4 block text-[12px] text-[#B7B7B7]">Tags <span className="text-[#666]">(separadas por virgula)</span><input className="mt-2 h-9 w-full rounded-md border border-[#2D2D2D] bg-[#101010] px-3 text-[13px] text-white outline-none focus:border-[#555]" onChange={(event) => setTags(event.target.value)} value={tags} /></label>
        <div className="mt-5 flex justify-end gap-2"><Button onClick={onClose} size="sm" type="button" variant="ghost">Cancelar</Button><Button disabled={!title.trim()} size="sm" type="submit" variant="create">Criar</Button></div>
      </form>
    </div>
  );
}

function debounce<T extends unknown[]>(callback: (...args: T) => void, delay: number) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const debounced = (...args: T) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => callback(...args), delay);
  };
  debounced.cancel = () => {
    if (timeout) clearTimeout(timeout);
  };
  return debounced;
}
