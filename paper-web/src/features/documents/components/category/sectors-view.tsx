"use client";

import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  File,
  FileText,
  Folder,
  FolderPlus,
  GitBranch,
  ImageIcon,
  Plus,
  Upload,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { sectorIconOptions } from "@/features/documents/data/category-data";
import type { SectorIconName } from "@/features/documents/types/category.types";
import { PaperFlowCanvas } from "@/features/flows/components/flow-viewer";
import { cn } from "@/lib/utils/cn";
import { formatFileSize } from "@/lib/utils/format-file-size";

type SectorFolder = { id: string; name: string; parentId: string | null };
type SectorItemBase = { folderId: string | null; id: string; name: string };
type SectorItem =
  | (SectorItemBase & { description: string; type: "workflow" })
  | (SectorItemBase & { content: string; type: "text" })
  | (SectorItemBase & { mimeType: string; previewUrl?: string; size: number; type: "file" });
type SectorWorkspace = {
  description: string;
  folders: SectorFolder[];
  icon: SectorIconName;
  id: string;
  items: SectorItem[];
  name: string;
};
type Modal = "sector" | "folder" | "workflow" | "text" | null;

const storageKey = "paper-sector-workspaces";
const inputClass = "mt-2 h-9 w-full rounded-md border border-[#2D2D2D] bg-[#101010] px-3 text-[13px] text-white outline-none focus:border-[#555]";
const textareaClass = "mt-2 min-h-28 w-full resize-y rounded-md border border-[#2D2D2D] bg-[#101010] px-3 py-2 text-[13px] leading-6 text-white outline-none focus:border-[#555]";

export function SectorsView() {
  const [sectors, setSectors] = useState<SectorWorkspace[]>([]);
  const [activeSectorId, setActiveSectorId] = useState<string | null>(null);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [ready, setReady] = useState(false);
  const activeSector = sectors.find((sector) => sector.id === activeSectorId);
  const activeItem = activeSector?.items.find((item) => item.id === activeItemId);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) setSectors(JSON.parse(stored) as SectorWorkspace[]);
      setReady(true);
    });
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (ready) window.localStorage.setItem(storageKey, JSON.stringify(sectors));
  }, [ready, sectors]);

  function createSector(name: string, description: string, icon: SectorIconName) {
    const sector: SectorWorkspace = {
      description,
      folders: [],
      icon,
      id: crypto.randomUUID(),
      items: [],
      name,
    };
    setSectors((current) => [...current, sector]);
    setActiveSectorId(sector.id);
    setActiveFolderId(null);
    setModal(null);
  }

  function updateActiveSector(updater: (sector: SectorWorkspace) => SectorWorkspace) {
    setSectors((current) => current.map((sector) => sector.id === activeSectorId ? updater(sector) : sector));
  }

  function createFolder(name: string) {
    updateActiveSector((sector) => ({
      ...sector,
      folders: [...sector.folders, { id: crypto.randomUUID(), name, parentId: activeFolderId }],
    }));
    setModal(null);
  }

  function createWorkflow(name: string, description: string) {
    updateActiveSector((sector) => ({
      ...sector,
      items: [...sector.items, { description, folderId: activeFolderId, id: crypto.randomUUID(), name, type: "workflow" }],
    }));
    setModal(null);
  }

  function createText(name: string, content: string) {
    const fileName = name.toLowerCase().endsWith(".txt") ? name : `${name}.txt`;
    updateActiveSector((sector) => ({
      ...sector,
      items: [...sector.items, { content, folderId: activeFolderId, id: crypto.randomUUID(), name: fileName, type: "text" }],
    }));
    setModal(null);
  }

  async function addFiles(files: FileList | File[]) {
    const uploaded: SectorItem[] = await Promise.all(Array.from(files).map(async (file) => ({
      folderId: activeFolderId,
      id: crypto.randomUUID(),
      mimeType: file.type || "application/octet-stream",
      name: file.name,
      previewUrl: file.type.startsWith("image/") ? await fileToDataUrl(file) : undefined,
      size: file.size,
      type: "file" as const,
    })));
    updateActiveSector((sector) => ({ ...sector, items: [...uploaded, ...sector.items] }));
  }

  function openSector(id: string) {
    setActiveSectorId(id);
    setActiveFolderId(null);
    setActiveItemId(null);
  }

  function backFromSector() {
    setActiveSectorId(null);
    setActiveFolderId(null);
    setActiveItemId(null);
  }

  function backFromFolder() {
    const folder = activeSector?.folders.find((item) => item.id === activeFolderId);
    setActiveFolderId(folder?.parentId ?? null);
  }

  if (activeSector && activeItem?.type === "workflow") {
    return <WorkflowDetail item={activeItem} onBack={() => setActiveItemId(null)} sector={activeSector} />;
  }

  if (activeSector && activeItem?.type === "text") {
    return <TextDetail item={activeItem} onBack={() => setActiveItemId(null)} sector={activeSector} />;
  }

  if (activeSector) {
    const activeFolder = activeSector.folders.find((folder) => folder.id === activeFolderId);
    const folders = activeSector.folders.filter((folder) => folder.parentId === activeFolderId);
    const items = activeSector.items.filter((item) => item.folderId === activeFolderId);
    const path = getFolderPath(activeSector.folders, activeFolderId);

    return (
      <>
        <section className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <button className="mb-3 inline-flex items-center gap-2 text-[12px] text-[#8A8A8A] hover:text-white" onClick={backFromSector} type="button">
              <ArrowLeft className="size-3.5" /> Todos os setores
            </button>
            <h1 className="text-[26px] font-semibold leading-tight tracking-normal">{activeSector.name}</h1>
            <p className="mt-2 text-[13px] text-[#8A8A8A]">{activeSector.description || "Organize processos e arquivos deste setor."}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setModal("folder")} size="sm" variant="create"><FolderPlus className="size-3.5" /> Nova pasta</Button>
            <Button onClick={() => setModal("workflow")} size="sm" variant="create"><GitBranch className="size-3.5" /> Novo workflow</Button>
            <Button onClick={() => setModal("text")} size="sm" variant="create"><FileText className="size-3.5" /> Novo texto</Button>
          </div>
        </section>

        <section className="border-t border-[#252525] pt-5">
          {activeFolder ? (
            <button className="mb-4 inline-flex items-center gap-2 text-[12px] text-[#8A8A8A] hover:text-white" onClick={backFromFolder} type="button">
              <ArrowLeft className="size-3.5" /> {path.slice(0, -1).map((folder) => folder.name).join(" / ") || activeSector.name}
            </button>
          ) : null}
          <div className="mb-4 flex items-center gap-1 text-[11px] text-[#666]">
            <span>{activeSector.name}</span>
            {path.map((folder) => <span className="flex items-center gap-1" key={folder.id}><ChevronRight className="size-3" />{folder.name}</span>)}
          </div>
          {folders.length === 0 && items.length === 0 ? <EmptyState text="Esta pasta ainda não possui itens." /> : null}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {folders.map((folder) => (
              <button className="flex min-h-28 items-center gap-3 rounded-md border border-[#252525] px-3 py-3 text-left transition-colors hover:bg-[#111]" key={folder.id} onClick={() => setActiveFolderId(folder.id)} type="button">
                <span className="grid size-9 place-items-center rounded-md bg-[#1C1C1C] text-[#8A8A8A]"><Folder className="size-4" /></span>
                <span className="min-w-0"><span className="block truncate text-[13.5px] font-medium text-white">{folder.name}</span><span className="mt-1 block text-[11px] text-[#777]">Subpasta</span></span>
              </button>
            ))}
            {items.map((item) => <ItemCard item={item} key={item.id} onOpen={() => setActiveItemId(item.id)} />)}
            <UploadCard onFiles={addFiles} />
          </div>
        </section>

        {modal === "folder" ? <NameModal label="Nome da pasta" onClose={() => setModal(null)} onCreate={createFolder} title="Nova pasta" /> : null}
        {modal === "workflow" ? <WorkflowModal onClose={() => setModal(null)} onCreate={createWorkflow} /> : null}
        {modal === "text" ? <TextModal onClose={() => setModal(null)} onCreate={createText} /> : null}
      </>
    );
  }

  return (
    <>
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-normal">Setores</h1>
          <p className="mt-2 text-[13px] text-[#8A8A8A]">Organize workflows, pastas e arquivos por área.</p>
        </div>
        <Button onClick={() => setModal("sector")} size="sm" variant="create"><Plus className="size-3.5" /> Criar setor</Button>
      </section>
      <section className="border-t border-[#252525] pt-5">
        {ready && sectors.length === 0 ? <EmptyState text="Nenhum setor criado ainda." /> : null}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sectors.map((sector) => <SectorCardButton key={sector.id} onClick={() => openSector(sector.id)} sector={sector} />)}
        </div>
      </section>
      {modal === "sector" ? <SectorModal onClose={() => setModal(null)} onCreate={createSector} /> : null}
    </>
  );
}

function SectorCardButton({ onClick, sector }: { onClick: () => void; sector: SectorWorkspace }) {
  const Icon = sectorIconOptions.find((option) => option.value === sector.icon)?.icon ?? Building2;
  return (
    <button className="rounded-md border border-[#252525] px-3 py-3 text-left transition-colors hover:bg-[#111]" onClick={onClick} type="button">
      <span className="grid size-8 place-items-center rounded-md bg-[#1C1C1C] text-[#8A8A8A]"><Icon className="size-4" /></span>
      <span className="mt-3 block text-[13.5px] font-medium text-white">{sector.name}</span>
      <span className="mt-1 line-clamp-2 block text-[12px] leading-5 text-[#8A8A8A]">{sector.description || "Workspace do setor."}</span>
      <span className="mt-2 block text-[11px] text-[#666]">{sector.folders.length} pastas · {sector.items.length} itens</span>
    </button>
  );
}

function ItemCard({ item, onOpen }: { item: SectorItem; onOpen: () => void }) {
  if (item.type === "file" && item.previewUrl) {
    return (
      <div className="flex min-h-40 flex-col overflow-hidden rounded-md border border-[#252525]">
        {/* Preview URLs are local data URLs created from user-selected files. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt={`Preview de ${item.name}`} className="min-h-28 flex-1 bg-[#101010] object-contain" src={item.previewUrl} />
        <span className="border-t border-[#252525] px-3 py-2"><span className="block truncate text-[13px] font-medium text-white">{item.name}</span><span className="mt-1 block text-[11px] text-[#777]">{formatFileSize(item.size)}</span></span>
      </div>
    );
  }

  const Icon = item.type === "workflow" ? GitBranch : item.type === "text" ? FileText : item.mimeType.startsWith("image/") ? ImageIcon : File;
  return (
    <button className="flex min-h-28 flex-col justify-between rounded-md border border-[#252525] px-3 py-3 text-left transition-colors hover:bg-[#111]" onClick={item.type === "file" ? undefined : onOpen} type="button">
      <span className="grid size-8 place-items-center rounded-md bg-[#1C1C1C] text-[#8A8A8A]"><Icon className="size-4" /></span>
      <span className="mt-4 min-w-0"><span className="block truncate text-[13px] font-medium text-white">{item.name}</span><span className="mt-1 block text-[11px] text-[#777]">{item.type === "workflow" ? "Workflow" : item.type === "text" ? "Arquivo de texto" : formatFileSize(item.size)}</span></span>
    </button>
  );
}

function UploadCard({ onFiles }: { onFiles: (files: FileList | File[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length) void onFiles(event.dataTransfer.files);
  }

  return (
    <button className={cn("flex min-h-28 flex-col items-center justify-center rounded-md border border-dashed border-[#3A3A3A] px-3 text-center transition-colors hover:border-[#666] hover:bg-[#111]", dragging && "border-[#8A8A8A] bg-[#151515]")} onClick={() => inputRef.current?.click()} onDragEnter={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDragOver={(event) => event.preventDefault()} onDrop={handleDrop} type="button">
      <span className="grid size-8 place-items-center rounded-full border border-[#3A3A3A] text-[#B7B7B7]"><Upload className="size-3.5" /></span>
      <span className="mt-2 text-[12px] font-medium text-white">Upload de arquivos</span>
      <span className="mt-1 text-[11px] text-[#777]">Clique ou arraste arquivos</span>
      <input className="hidden" multiple onChange={(event) => event.target.files && void onFiles(event.target.files)} ref={inputRef} type="file" />
    </button>
  );
}

function WorkflowDetail({ item, onBack, sector }: { item: Extract<SectorItem, { type: "workflow" }>; onBack: () => void; sector: SectorWorkspace }) {
  return (
    <section>
      <button className="mb-4 inline-flex items-center gap-2 text-[12px] text-[#8A8A8A] hover:text-white" onClick={onBack} type="button"><ArrowLeft className="size-3.5" /> Voltar para {sector.name}</button>
      <div className="mb-4"><p className="text-[11px] text-[#666]">{sector.name} / Workflow</p><h1 className="mt-2 text-[26px] font-semibold text-white">{item.name}</h1><p className="mt-2 text-[13px] text-[#8A8A8A]">{item.description || "Workflow do setor."}</p></div>
      <PaperFlowCanvas className="h-[calc(100vh-240px)] min-h-[520px]" editable flowId={`sector-${item.id}`} initialTitle={item.name} />
    </section>
  );
}

function TextDetail({ item, onBack, sector }: { item: Extract<SectorItem, { type: "text" }>; onBack: () => void; sector: SectorWorkspace }) {
  return (
    <section>
      <button className="mb-4 inline-flex items-center gap-2 text-[12px] text-[#8A8A8A] hover:text-white" onClick={onBack} type="button"><ArrowLeft className="size-3.5" /> Voltar para {sector.name}</button>
      <div className="rounded-md border border-[#252525] bg-[#101010] p-5"><p className="text-[11px] text-[#666]">{sector.name} / Arquivo de texto</p><h1 className="mt-2 text-[22px] font-semibold text-white">{item.name}</h1><p className="mt-5 whitespace-pre-wrap border-t border-[#252525] pt-5 text-[13px] leading-6 text-[#B7B7B7]">{item.content || "Arquivo vazio."}</p></div>
    </section>
  );
}

function SectorModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string, description: string, icon: SectorIconName) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState<SectorIconName>("building");
  return <ModalFrame onClose={onClose} title="Criar setor"><form onSubmit={(event) => { event.preventDefault(); if (name.trim()) onCreate(name.trim(), description.trim(), icon); }}><Field label="Nome do setor"><input autoFocus className={inputClass} onChange={(event) => setName(event.target.value)} value={name} /></Field><Field label="Descrição"><textarea className={textareaClass} onChange={(event) => setDescription(event.target.value)} value={description} /></Field><div className="mt-4"><p className="text-[12px] text-[#B7B7B7]">Ícone</p><div className="mt-2 flex flex-wrap gap-2">{sectorIconOptions.map((option) => <button className={cn("grid size-9 place-items-center rounded-md border border-[#2D2D2D] text-[#8A8A8A] hover:bg-[#1C1C1C]", icon === option.value && "border-[#666] bg-[#1C1C1C] text-white")} key={option.value} onClick={() => setIcon(option.value)} title={option.label} type="button"><option.icon className="size-4" /></button>)}</div></div><Actions disabled={!name.trim()} onClose={onClose} /></form></ModalFrame>;
}

function NameModal({ label, onClose, onCreate, title }: { label: string; onClose: () => void; onCreate: (name: string) => void; title: string }) {
  const [name, setName] = useState("");
  return <ModalFrame onClose={onClose} title={title}><form onSubmit={(event: FormEvent) => { event.preventDefault(); if (name.trim()) onCreate(name.trim()); }}><Field label={label}><input autoFocus className={inputClass} onChange={(event: ChangeEvent<HTMLInputElement>) => setName(event.target.value)} value={name} /></Field><Actions disabled={!name.trim()} onClose={onClose} /></form></ModalFrame>;
}

function WorkflowModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string, description: string) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  return <ModalFrame onClose={onClose} title="Novo workflow"><form onSubmit={(event) => { event.preventDefault(); if (name.trim()) onCreate(name.trim(), description.trim()); }}><Field label="Nome do workflow"><input autoFocus className={inputClass} onChange={(event) => setName(event.target.value)} value={name} /></Field><Field label="Descrição"><textarea className={textareaClass} onChange={(event) => setDescription(event.target.value)} value={description} /></Field><Actions disabled={!name.trim()} onClose={onClose} /></form></ModalFrame>;
}

function TextModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string, content: string) => void }) {
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  return <ModalFrame onClose={onClose} title="Novo arquivo de texto"><form onSubmit={(event) => { event.preventDefault(); if (name.trim()) onCreate(name.trim(), content); }}><Field label="Nome do arquivo"><input autoFocus className={inputClass} onChange={(event) => setName(event.target.value)} value={name} /></Field><Field label="Conteúdo"><textarea className={cn(textareaClass, "min-h-40")} onChange={(event) => setContent(event.target.value)} value={content} /></Field><Actions disabled={!name.trim()} onClose={onClose} /></form></ModalFrame>;
}

function ModalFrame({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  return <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 px-4 py-6" onMouseDown={onClose}><div className="w-full max-w-md rounded-md border border-[#2D2D2D] bg-[#141414] p-4 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}><div className="mb-4 flex items-center justify-between"><h2 className="text-[15px] font-medium text-white">{title}</h2><button className="text-[#777] hover:text-white" onClick={onClose} type="button"><X className="size-4" /></button></div>{children}</div></div>;
}

function Field({ children, label }: { children: React.ReactNode; label: string }) {
  return <label className="mt-4 block text-[12px] text-[#B7B7B7] first:mt-0">{label}{children}</label>;
}

function Actions({ disabled, onClose }: { disabled: boolean; onClose: () => void }) {
  return <div className="mt-5 flex justify-end gap-2"><Button onClick={onClose} size="sm" type="button" variant="ghost">Cancelar</Button><Button disabled={disabled} size="sm" type="submit" variant="create">Criar</Button></div>;
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-md border border-dashed border-[#333] px-4 py-8 text-center text-[13px] text-[#8A8A8A]">{text}</div>;
}

function getFolderPath(folders: SectorFolder[], activeFolderId: string | null) {
  const path: SectorFolder[] = [];
  let currentId = activeFolderId;
  while (currentId) {
    const folder = folders.find((item) => item.id === currentId);
    if (!folder) break;
    path.unshift(folder);
    currentId = folder.parentId;
  }
  return path;
}

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
