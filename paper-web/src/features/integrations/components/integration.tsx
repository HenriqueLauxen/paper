"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronDown, ChevronRight, File, FileText, Folder, FolderPlus, GitBranch, ImageIcon, Link2, Plus, Search, Upload, X, icons, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import {
  createIntegration,
  createIntegrationFolder,
  createIntegrationText,
  createIntegrationWorkflow,
  listIntegrations,
  uploadIntegrationFile,
} from "@/features/integrations/api/integrations.api";
import type { IntegrationFolder, IntegrationItem, PaperIntegration } from "@/features/integrations/types";
import { addStoredOperationalFlow } from "@/features/operations/data/flows";
import { cn } from "@/lib/utils/cn";
import { formatFileSize } from "@/lib/utils/format-file-size";

type Modal = "integration" | "folder" | "text" | "upload" | "workflow" | null;

const quickIcons = ["Link2", "Webhook", "Workflow", "Shapes"];
const iconLibrary = icons as Record<string, LucideIcon>;
const inputClass = "mt-2 h-9 w-full rounded-md border border-[#2D2D2D] bg-[#101010] px-3 text-[13px] text-white outline-none focus:border-[#555]";
const textareaClass = "mt-2 min-h-32 w-full resize-y rounded-md border border-[#2D2D2D] bg-[#101010] px-3 py-2 text-[13px] leading-6 text-white outline-none focus:border-[#555]";

export function IntegrationsView() {
  const [integrations, setIntegrations] = useState<PaperIntegration[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [openFolders, setOpenFolders] = useState<string[]>([]);
  const [modal, setModal] = useState<Modal>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const active = integrations.find((integration) => integration.id === activeId);

  useEffect(() => {
    void listIntegrations()
      .then((items) => setIntegrations(items))
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Não foi possível carregar integrações."))
      .finally(() => setReady(true));
  }, []);

  function updateActive(updater: (integration: PaperIntegration) => PaperIntegration) {
    setIntegrations((current) => current.map((integration) => integration.id === activeId ? updater(integration) : integration));
  }

  async function createNewIntegration(name: string, icon: string) {
    try {
      const integration = await createIntegration({ icon, name });
      setIntegrations((current) => [integration, ...current]);
      setModal(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível criar a integração.");
    }
  }

  async function createNewFolder(name: string) {
    if (!active) return;
    try {
      const folder = await createIntegrationFolder(active.id, { name });
      updateActive((integration) => ({ ...integration, folders: [...integration.folders, folder] }));
      setModal(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível criar a pasta.");
    }
  }

  async function addItem(folderId: string, item: IntegrationItem) {
    if (!active) return;
    try {
      const created = item.type === "text"
        ? await createIntegrationText(active.id, { content: item.content, folderId, name: item.name })
        : item.type === "workflow"
          ? await createIntegrationWorkflow(active.id, { description: item.description, folderId, name: item.name })
          : item;

      updateActive((integration) => ({
        ...integration,
        folders: integration.folders.map((folder) => folder.id === folderId ? { ...folder, items: [created, ...folder.items] } : folder),
      }));
      if (created.type === "workflow") {
        addStoredOperationalFlow({ description: created.description || `Workflow da integração ${active.name}.`, id: created.id, tags: ["Integração", active.name], title: created.name });
      }
      setOpenFolders((current) => current.includes(folderId) ? current : [...current, folderId]);
      setModal(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível criar o item.");
    }
  }

  async function uploadFiles(folderId: string, files: File[]) {
    if (!active) return;
    try {
      const uploaded = await Promise.all(files.map((file) => uploadIntegrationFile(active.id, folderId, file)));
      updateActive((integration) => ({
        ...integration,
        folders: integration.folders.map((folder) => folder.id === folderId ? { ...folder, items: [...uploaded, ...folder.items] } : folder),
      }));
      setOpenFolders((current) => current.includes(folderId) ? current : [...current, folderId]);
      setModal(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível enviar o arquivo.");
    }
  }

  if (active) {
    return (
      <>
        <section className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <button className="mb-3 inline-flex items-center gap-2 text-[12px] text-[#8A8A8A] hover:text-white" onClick={() => setActiveId(null)} type="button"><ArrowLeft className="size-3.5" /> Todas as integrações</button>
            <div className="flex items-center gap-3"><IntegrationIcon className="size-12" name={active.icon} /><div><h1 className="text-[26px] font-semibold leading-tight tracking-normal">{active.name}</h1><p className="mt-1 text-[12px] text-[#777]">Documentação e workflows da integração.</p></div></div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setModal("folder")} size="sm" variant="create"><FolderPlus className="size-3.5" /> Nova pasta</Button>
            <Button disabled={active.folders.length === 0} onClick={() => setModal("text")} size="sm" variant="create"><FileText className="size-3.5" /> Novo texto</Button>
            <Button disabled={active.folders.length === 0} onClick={() => setModal("workflow")} size="sm" variant="create"><GitBranch className="size-3.5" /> Novo workflow</Button>
            <Button disabled={active.folders.length === 0} onClick={() => setModal("upload")} size="sm" variant="create"><Upload className="size-3.5" /> Upload</Button>
          </div>
        </section>
        <section className="border-t border-[#252525] pt-5">
          {error ? <p className="mb-3 rounded-md border border-red-400/30 bg-red-950/20 px-3 py-2 text-[12px] text-red-200">{error}</p> : null}
          {active.folders.length === 0 ? <EmptyState text="Crie uma pasta para organizar documentação e workflows." /> : null}
          <div className="space-y-2">{active.folders.map((folder) => <FolderRow folder={folder} key={folder.id} onToggle={() => setOpenFolders((current) => current.includes(folder.id) ? current.filter((id) => id !== folder.id) : [...current, folder.id])} open={openFolders.includes(folder.id)} />)}</div>
        </section>
        {modal === "folder" ? <NameModal label="Nome da pasta" onClose={() => setModal(null)} onCreate={(name) => { void createNewFolder(name); }} title="Nova pasta" /> : null}
        {modal === "text" ? <TextModal folders={active.folders} onClose={() => setModal(null)} onCreate={addItem} /> : null}
        {modal === "workflow" ? <WorkflowModal folders={active.folders} onClose={() => setModal(null)} onCreate={addItem} /> : null}
        {modal === "upload" ? <UploadModal folders={active.folders} onClose={() => setModal(null)} onUpload={(folderId, files) => { void uploadFiles(folderId, files); }} /> : null}
      </>
    );
  }

  return (
    <>
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-[26px] font-semibold leading-tight tracking-normal">Integrações</h1><p className="mt-2 text-[13px] text-[#8A8A8A]">Organize documentação e workflows por integração.</p></div>
        <Button onClick={() => setModal("integration")} size="sm" variant="create"><Plus className="size-3.5" /> Adicionar Integração</Button>
      </section>
      <section className="border-t border-[#252525] pt-5">
        {error ? <p className="mb-3 rounded-md border border-red-400/30 bg-red-950/20 px-3 py-2 text-[12px] text-red-200">{error}</p> : null}
        {ready && integrations.length === 0 ? <EmptyState text="Nenhuma integração adicionada ainda." /> : null}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {integrations.map((integration) => (
            <button className="grid min-h-32 grid-cols-[30%_70%] overflow-hidden rounded-md border border-[#252525] text-left transition-colors hover:bg-[#111]" key={integration.id} onClick={() => setActiveId(integration.id)} type="button">
              <IntegrationIcon className="h-full min-h-32 w-full rounded-none" name={integration.icon} />
              <span className="flex min-w-0 flex-col justify-center px-4 py-3"><span className="block truncate text-[14px] font-medium text-white">{integration.name}</span><span className="mt-2 block text-[12px] text-[#8A8A8A]">{integration.folders.length} pastas</span><span className="mt-1 block text-[12px] text-[#8A8A8A]">{integration.folders.reduce((total, folder) => total + folder.items.length, 0)} itens</span></span>
            </button>
          ))}
        </div>
      </section>
      {modal === "integration" ? <IntegrationModal onClose={() => setModal(null)} onCreate={(name, icon) => { void createNewIntegration(name, icon); }} /> : null}
    </>
  );
}

function FolderRow({ folder, onToggle, open }: { folder: IntegrationFolder; onToggle: () => void; open: boolean }) {
  return <div className="rounded-md border border-[#252525]"><button className="flex h-10 w-full items-center gap-2 px-3 text-left text-[13px] text-white hover:bg-[#111]" onClick={onToggle} type="button">{open ? <ChevronDown className="size-3.5 text-[#777]" /> : <ChevronRight className="size-3.5 text-[#777]" />}<Folder className="size-3.5 text-[#777]" /><span className="font-medium">{folder.name}</span><span className="ml-auto text-[11px] text-[#666]">{folder.items.length} itens</span></button>{open ? <div className="divide-y divide-[#252525] border-t border-[#252525]">{folder.items.length === 0 ? <p className="px-3 py-3 text-[12px] text-[#777]">Pasta vazia.</p> : folder.items.map((item) => <ItemRow item={item} key={item.id} />)}</div> : null}</div>;
}

function ItemRow({ item }: { item: IntegrationItem }) {
  const [expanded, setExpanded] = useState(false);
  const Icon = item.type === "workflow" ? GitBranch : item.type === "upload" ? (item.mimeType.startsWith("image/") ? ImageIcon : File) : FileText;
  const detail = item.type === "workflow" ? item.description : item.type === "text" ? item.content : `${item.mimeType || "Arquivo"} - ${formatFileSize(item.size)}`;
  return <button className="w-full px-3 py-3 text-left hover:bg-[#111]" onClick={() => setExpanded(!expanded)} type="button"><span className="flex items-center gap-2 text-[13px] font-medium text-white"><Icon className="size-3.5 text-[#777]" />{item.name}</span>{expanded ? <p className="mt-3 whitespace-pre-wrap border-t border-[#252525] pt-3 text-[12px] leading-5 text-[#B7B7B7]">{detail || "Sem descrição."}</p> : null}</button>;
}

function IntegrationModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string, icon: string) => void }) {
  const [name, setName] = useState(""); const [icon, setIcon] = useState("Link2"); const [showAll, setShowAll] = useState(false);
  return <ModalFrame onClose={onClose} title="Adicionar Integração"><form onSubmit={(event) => { event.preventDefault(); if (name.trim()) onCreate(name.trim(), icon); }}><Field label="Nome da integração"><input autoFocus className={inputClass} onChange={(event) => setName(event.target.value)} value={name} /></Field><div className="mt-4"><p className="text-[12px] text-[#B7B7B7]">Ícone da integração</p><div className="mt-2 flex gap-2">{quickIcons.map((iconName) => <IconButton key={iconName} name={iconName} onClick={() => setIcon(iconName)} selected={icon === iconName} />)}<button aria-label="Ver todos os ícones" className="grid size-9 place-items-center rounded-md border border-dashed border-[#3A3A3A] text-[#8A8A8A] hover:bg-[#1C1C1C] hover:text-white" onClick={() => setShowAll(true)} type="button"><Plus className="size-4" /></button></div></div><div className="mt-4 flex items-center gap-3 rounded-md border border-[#252525] bg-[#101010] px-3 py-3"><IntegrationIcon className="size-12" name={icon} /><span><span className="block text-[11px] text-[#666]">Preview</span><span className="mt-1 block text-[13px] text-white">{name || "Nome da integração"}</span></span></div><Actions disabled={!name.trim()} onClose={onClose} /></form>{showAll ? <IconLibraryModal onClose={() => setShowAll(false)} onSelect={(iconName) => { setIcon(iconName); setShowAll(false); }} selected={icon} /> : null}</ModalFrame>;
}

function IconLibraryModal({ onClose, onSelect, selected }: { onClose: () => void; onSelect: (name: string) => void; selected: string }) {
  const [search, setSearch] = useState("");
  const options = useMemo(() => Object.keys(iconLibrary).filter((name) => name.toLowerCase().includes(search.toLowerCase())).sort(), [search]);
  return <div className="fixed inset-0 z-[60] grid place-items-center bg-black/75 px-4" onMouseDown={onClose}><div className="flex max-h-[min(680px,calc(100vh-4rem))] w-full max-w-2xl flex-col rounded-md border border-[#303030] bg-[#181818] p-4 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}><div className="mb-4 flex items-center justify-between"><h3 className="text-[15px] font-medium text-white">Biblioteca de ícones</h3><button className="text-[#777] hover:text-white" onClick={onClose} type="button"><X className="size-4" /></button></div><label className="flex h-9 items-center gap-2 rounded-md border border-[#2D2D2D] bg-[#101010] px-3 text-[#777]"><Search className="size-3.5" /><input autoFocus className="min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none" onChange={(event) => setSearch(event.target.value)} placeholder="Buscar ícone" value={search} /></label><div className="mt-4 grid min-h-0 grid-cols-5 gap-2 overflow-y-auto sm:grid-cols-8">{options.map((name) => <IconButton key={name} name={name} onClick={() => onSelect(name)} selected={selected === name} />)}</div></div></div>;
}

function IconButton({ name, onClick, selected }: { name: string; onClick: () => void; selected: boolean }) {
  const Icon = iconLibrary[name] ?? Link2;
  return <button aria-label={name} className={cn("grid size-9 place-items-center rounded-md border border-[#2D2D2D] text-[#8A8A8A] hover:bg-[#1C1C1C] hover:text-white", selected && "border-[#666] bg-[#1C1C1C] text-white")} onClick={onClick} title={name} type="button"><Icon className="size-4" /></button>;
}

function IntegrationIcon({ className, name }: { className?: string; name: string }) {
  const Icon = iconLibrary[name] ?? Link2;
  return <span className={cn("grid size-12 shrink-0 place-items-center rounded-md bg-[#1C1C1C] text-[#B7B7B7]", className)}><Icon className="size-[42%]" /></span>;
}

function NameModal({ label, onClose, onCreate, title }: { label: string; onClose: () => void; onCreate: (name: string) => void; title: string }) {
  const [name, setName] = useState("");
  return <ModalFrame onClose={onClose} title={title}><form onSubmit={(event) => { event.preventDefault(); if (name.trim()) onCreate(name.trim()); }}><Field label={label}><input autoFocus className={inputClass} onChange={(event) => setName(event.target.value)} value={name} /></Field><Actions disabled={!name.trim()} onClose={onClose} /></form></ModalFrame>;
}

function TextModal({ folders, onClose, onCreate }: { folders: IntegrationFolder[]; onClose: () => void; onCreate: (folderId: string, item: IntegrationItem) => void }) {
  const [folderId, setFolderId] = useState(folders[0]?.id ?? ""); const [name, setName] = useState(""); const [content, setContent] = useState("");
  return <ModalFrame onClose={onClose} title="Novo arquivo de texto"><form onSubmit={(event) => { event.preventDefault(); if (name.trim()) onCreate(folderId, { content, id: crypto.randomUUID(), name: name.trim(), type: "text" }); }}><FolderSelect folders={folders} onChange={setFolderId} value={folderId} /><Field label="Nome do arquivo"><input className={inputClass} onChange={(event) => setName(event.target.value)} value={name} /></Field><Field label="Conteúdo"><textarea className={textareaClass} onChange={(event) => setContent(event.target.value)} value={content} /></Field><Actions disabled={!name.trim()} onClose={onClose} /></form></ModalFrame>;
}

function WorkflowModal({ folders, onClose, onCreate }: { folders: IntegrationFolder[]; onClose: () => void; onCreate: (folderId: string, item: IntegrationItem) => void }) {
  const [folderId, setFolderId] = useState(folders[0]?.id ?? ""); const [name, setName] = useState(""); const [description, setDescription] = useState("");
  return <ModalFrame onClose={onClose} title="Novo workflow"><form onSubmit={(event) => { event.preventDefault(); if (name.trim()) onCreate(folderId, { description: description.trim(), id: crypto.randomUUID(), name: name.trim(), type: "workflow" }); }}><FolderSelect folders={folders} onChange={setFolderId} value={folderId} /><Field label="Nome do workflow"><input className={inputClass} onChange={(event) => setName(event.target.value)} value={name} /></Field><Field label="Descrição"><textarea className={textareaClass} onChange={(event) => setDescription(event.target.value)} value={description} /></Field><Actions disabled={!name.trim()} onClose={onClose} /></form></ModalFrame>;
}

function UploadModal({ folders, onClose, onUpload }: { folders: IntegrationFolder[]; onClose: () => void; onUpload: (folderId: string, files: File[]) => void }) {
  const [folderId, setFolderId] = useState(folders[0]?.id ?? "");
  const [files, setFiles] = useState<File[]>([]);

  return <ModalFrame onClose={onClose} title="Upload de arquivos"><form onSubmit={(event) => { event.preventDefault(); onUpload(folderId, files); }}><FolderSelect folders={folders} onChange={setFolderId} value={folderId} /><Field label="Arquivos"><label className="mt-2 flex min-h-24 items-center justify-center rounded-md border border-dashed border-[#3A3A3A] bg-[#101010] px-4 text-center text-[12px] text-[#8A8A8A] hover:border-[#666] hover:text-white"><span>{files.length > 0 ? `${files.length} arquivo(s) selecionado(s)` : "Clique para selecionar arquivos"}</span><input className="hidden" multiple onChange={(event) => setFiles(Array.from(event.target.files ?? []))} type="file" /></label></Field><Actions disabled={files.length === 0} onClose={onClose} /></form></ModalFrame>;
}

function FolderSelect({ folders, onChange, value }: { folders: IntegrationFolder[]; onChange: (value: string) => void; value: string }) {
  return <Field label="Pasta"><Dropdown className="mt-2" onValueChange={onChange} options={folders.map((folder) => ({ label: folder.name, value: folder.id }))} value={value} /></Field>;
}

function Field({ children, label }: { children: React.ReactNode; label: string }) {
  return <label className="mt-4 block text-[12px] text-[#B7B7B7] first:mt-0">{label}{children}</label>;
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-md border border-dashed border-[#333] px-4 py-8 text-center text-[13px] text-[#8A8A8A]">{text}</div>;
}

function ModalFrame({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  return <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 px-4 py-6" onMouseDown={onClose}><div className="w-full max-w-md rounded-md border border-[#2D2D2D] bg-[#141414] p-4 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}><div className="mb-4 flex items-center justify-between"><h2 className="text-[15px] font-medium text-white">{title}</h2><button className="text-[#777] hover:text-white" onClick={onClose} type="button"><X className="size-4" /></button></div>{children}</div></div>;
}

function Actions({ disabled, onClose }: { disabled: boolean; onClose: () => void }) {
  return <div className="mt-5 flex justify-end gap-2"><Button onClick={onClose} size="sm" type="button" variant="ghost">Cancelar</Button><Button disabled={disabled} size="sm" type="submit" variant="create">Criar</Button></div>;
}
