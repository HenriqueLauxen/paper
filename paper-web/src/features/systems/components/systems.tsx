"use client";

import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Boxes,
  Database,
  File,
  FileCode2,
  FilePlus2,
  FileText,
  Folder,
  FolderPlus,
  ImageIcon,
  Plus,
  Server,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { PaperSystem, SystemFile } from "@/features/systems/types";
import { cn } from "@/lib/utils/cn";
import { formatFileSize } from "@/lib/utils/format-file-size";

const storageKey = "paper-systems";
type CreatableFileType = "text" | "docx" | "pdf";

const creatableFileTypes: Array<{ extension: string; label: string; mimeType: string; value: CreatableFileType }> = [
  { extension: ".txt", label: "Texto", mimeType: "text/plain", value: "text" },
  { extension: ".docx", label: "DOCX", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", value: "docx" },
  { extension: ".pdf", label: "PDF", mimeType: "application/pdf", value: "pdf" },
];
const iconOptions = [
  { icon: Database, value: "database" },
  { icon: Server, value: "server" },
  { icon: Boxes, value: "boxes" },
  { icon: FileCode2, value: "code" },
];

export function SystemsView({
  activeSlug,
  onOpenSystem,
}: {
  activeSlug?: string;
  onOpenSystem: (slug: string) => void;
}) {
  const [systems, setSystems] = useState<PaperSystem[]>([]);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [modal, setModal] = useState<"system" | "folder" | "file" | null>(null);
  const [isReady, setIsReady] = useState(false);
  const activeSystem = systems.find((system) => system.slug === activeSlug);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) setSystems(JSON.parse(stored) as PaperSystem[]);
      setIsReady(true);
    });

    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!isReady) return;
    window.localStorage.setItem(storageKey, JSON.stringify(systems));
  }, [isReady, systems]);

  function createSystem(name: string, icon: string, logoUrl: string) {
    const slugBase = toSlug(name);
    let slug = slugBase;
    let suffix = 2;
    while (systems.some((system) => system.slug === slug)) slug = `${slugBase}-${suffix++}`;

    const nextSystems = [
      ...systems,
      { files: [], folders: [], icon, logoUrl, name, slug },
    ];
    setSystems(nextSystems);
    window.localStorage.setItem(storageKey, JSON.stringify(nextSystems));
    setModal(null);
  }

  function createFolder(name: string) {
    if (!activeSystem) return;
    updateActiveSystem({
      ...activeSystem,
      folders: [...activeSystem.folders, { id: crypto.randomUUID(), name }],
    });
    setModal(null);
  }

  async function addFiles(files: FileList | File[]) {
    if (!activeSystem) return;
    const uploaded: SystemFile[] = await Promise.all(
      Array.from(files).map(async (file) => ({
        folderId: activeFolderId,
        id: crypto.randomUUID(),
        mimeType: file.type || mimeTypeFromName(file.name),
        name: file.name,
        previewUrl: isPreviewableImage(file.type, file.name) ? await fileToDataUrl(file) : undefined,
        size: file.size,
      }))
    );
    updateActiveSystem({ ...activeSystem, files: [...uploaded, ...activeSystem.files] });
  }

  function createFile(name: string, type: CreatableFileType, content: string) {
    if (!activeSystem || !activeFolderId) return;
    const fileType = creatableFileTypes.find((item) => item.value === type) ?? creatableFileTypes[0];
    const fileName = name.toLowerCase().endsWith(fileType.extension) ? name : `${name}${fileType.extension}`;
    const file: SystemFile = {
      content,
      folderId: activeFolderId,
      id: crypto.randomUUID(),
      mimeType: fileType.mimeType,
      name: fileName,
      size: new Blob([content]).size,
    };
    updateActiveSystem({ ...activeSystem, files: [file, ...activeSystem.files] });
    setModal(null);
  }

  function updateActiveSystem(system: PaperSystem) {
    setSystems((current) => current.map((item) => (item.slug === system.slug ? system : item)));
  }

  if (activeSlug) {
    return (
      <>
        {activeSystem ? (
          <SystemDetail
            activeFolderId={activeFolderId}
            onAddFiles={addFiles}
            onBackToRoot={() => setActiveFolderId(null)}
            onCreateFile={() => setModal("file")}
            onCreateFolder={() => setModal("folder")}
            onOpenFolder={setActiveFolderId}
            system={activeSystem}
          />
        ) : (
          <p className="text-[13px] text-[#8A8A8A]">{isReady ? "Sistema nao encontrado." : "Carregando sistema..."}</p>
        )}
        {modal === "folder" ? <FolderModal onClose={() => setModal(null)} onCreate={createFolder} /> : null}
        {modal === "file" ? <FileModal onClose={() => setModal(null)} onCreate={createFile} /> : null}
      </>
    );
  }

  return (
    <>
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-normal">Sistemas</h1>
          <p className="mt-2 text-[13px] text-[#8A8A8A]">Organize arquivos e pastas por sistema.</p>
        </div>
        <Button onClick={() => setModal("system")} size="sm" variant="create">
          <Plus className="size-3.5" />
          Novo Sistema
        </Button>
      </section>

      <section className="border-t border-[#252525] pt-5">
        {systems.length === 0 && isReady ? (
          <p className="text-[13px] text-[#8A8A8A]">Nenhum sistema criado ainda.</p>
        ) : null}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {systems.map((system) => (
            <button
              className="grid min-h-32 grid-cols-[30%_70%] overflow-hidden rounded-md border border-[#252525] text-left transition-colors hover:bg-[#111]"
              key={system.slug}
              onClick={() => onOpenSystem(system.slug)}
              type="button"
            >
              <SystemCardLogo icon={system.icon} logoUrl={system.logoUrl} name={system.name} />
              <span className="flex min-w-0 flex-col justify-center px-4 py-3">
                <span className="block truncate text-[14px] font-medium text-white">{system.name}</span>
                <span className="mt-2 block text-[12px] text-[#8A8A8A]">{system.folders.length} pastas</span>
                <span className="mt-1 block text-[12px] text-[#8A8A8A]">{system.files.length} arquivos</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {modal === "system" ? <SystemModal onClose={() => setModal(null)} onCreate={createSystem} /> : null}
    </>
  );
}

function SystemDetail({
  activeFolderId,
  onAddFiles,
  onBackToRoot,
  onCreateFile,
  onCreateFolder,
  onOpenFolder,
  system,
}: {
  activeFolderId: string | null;
  onAddFiles: (files: FileList | File[]) => void;
  onBackToRoot: () => void;
  onCreateFile: () => void;
  onCreateFolder: () => void;
  onOpenFolder: (id: string) => void;
  system: PaperSystem;
}) {
  const activeFolder = system.folders.find((folder) => folder.id === activeFolderId);
  const files = system.files.filter((file) => file.folderId === activeFolderId);

  return (
    <>
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <SystemLogo className="size-16" icon={system.icon} logoUrl={system.logoUrl} name={system.name} />
          <div>
            <h1 className="text-[26px] font-semibold leading-tight tracking-normal">{system.name}</h1>
            <p className="mt-1 text-[12px] text-[#777]">{activeFolder ? `Pasta / ${activeFolder.name}` : "Arquivos gerais do sistema"}</p>
          </div>
        </div>
        {!activeFolder ? (
          <Button onClick={onCreateFolder} size="sm" variant="create">
            <FolderPlus className="size-3.5" />
            Nova pasta
          </Button>
        ) : (
          <Button onClick={onCreateFile} size="sm" variant="create">
            <FilePlus2 className="size-3.5" />
            Novo arquivo
          </Button>
        )}
      </section>

      <section className="border-t border-[#252525] pt-5">
        {activeFolder ? (
          <button className="mb-4 inline-flex items-center gap-2 text-[12px] text-[#8A8A8A] hover:text-white" onClick={onBackToRoot} type="button">
            <ArrowLeft className="size-3.5" /> Voltar para {system.name}
          </button>
        ) : null}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {!activeFolder
            ? system.folders.map((folder) => (
                <button className="flex min-h-24 items-center gap-3 rounded-md border border-[#252525] px-3 py-3 text-left transition-colors hover:bg-[#111]" key={folder.id} onClick={() => onOpenFolder(folder.id)} type="button">
                  <span className="grid size-9 place-items-center rounded-md bg-[#1C1C1C] text-[#8A8A8A]"><Folder className="size-4" /></span>
                  <span>
                    <span className="block text-[13.5px] font-medium text-white">{folder.name}</span>
                    <span className="mt-1 block text-[11px] text-[#777]">{system.files.filter((file) => file.folderId === folder.id).length} arquivos</span>
                  </span>
                </button>
              ))
            : null}
          {files.map((file) => <FileCard file={file} key={file.id} />)}
          <UploadCard onFiles={onAddFiles} />
        </div>
      </section>
    </>
  );
}

function UploadCard({ onFiles }: { onFiles: (files: FileList | File[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files.length) onFiles(event.dataTransfer.files);
  }

  return (
    <button
      className={cn(
        "flex min-h-32 flex-col items-center justify-center rounded-md border border-dashed border-[#3A3A3A] px-3 text-center transition-colors hover:border-[#666] hover:bg-[#111]",
        isDragging && "border-[#8A8A8A] bg-[#151515]"
      )}
      onClick={() => inputRef.current?.click()}
      onDragEnter={(event) => { event.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
      type="button"
    >
      <span className="grid size-8 place-items-center rounded-full border border-[#3A3A3A] text-[#B7B7B7]"><Plus className="size-4" /></span>
      <span className="mt-2 text-[12px] font-medium text-white">Upload de itens</span>
      <span className="mt-1 text-[11px] text-[#777]">Clique ou arraste arquivos</span>
      <input className="hidden" multiple onChange={(event) => event.target.files && onFiles(event.target.files)} ref={inputRef} type="file" />
    </button>
  );
}

function FileCard({ file }: { file: SystemFile }) {
  const Icon = file.mimeType.startsWith("image/") ? ImageIcon : file.mimeType.includes("text") ? FileText : File;
  if (file.previewUrl) {
    return (
      <div className="flex min-h-44 flex-col overflow-hidden rounded-md border border-[#252525]">
        {/* Preview URLs are local data URLs created from user-selected files. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt={`Preview de ${file.name}`} className="min-h-32 flex-1 bg-[#101010] object-contain" src={file.previewUrl} />
        <span className="min-w-0 border-t border-[#252525] px-3 py-2.5">
          <span className="block truncate text-[13px] font-medium text-white">{file.name}</span>
          <span className="mt-1 block text-[11px] text-[#777]">{formatFileSize(file.size)}</span>
        </span>
      </div>
    );
  }

  return (
    <div className="flex min-h-44 flex-col overflow-hidden rounded-md border border-[#252525]">
      <span className="grid min-h-32 flex-1 place-items-center bg-[#101010] text-[#8A8A8A]">
        <Icon className="size-10" />
      </span>
      <span className="min-w-0 border-t border-[#252525] px-3 py-2.5">
        <span className="block truncate text-[13px] font-medium text-white">{file.name}</span>
        <span className="mt-1 block text-[11px] text-[#777]">{formatFileSize(file.size)}</span>
      </span>
    </div>
  );
}

function SystemLogo({ className, icon, logoUrl, name }: { className?: string; icon: string; logoUrl: string; name: string }) {
  const Icon = iconOptions.find((option) => option.value === icon)?.icon ?? Database;
  return logoUrl ? (
    // Logo URLs are user-provided and cannot use a fixed next/image remote allowlist.
    // eslint-disable-next-line @next/next/no-img-element
    <img alt="" className={cn("size-12 shrink-0 rounded-md object-cover", className)} src={logoUrl} />
  ) : (
    <span className={cn("grid size-12 shrink-0 place-items-center rounded-md bg-[#1C1C1C] text-[#B7B7B7]", className)} title={name}>
      <Icon className="size-[42%]" />
    </span>
  );
}

function SystemCardLogo({ icon, logoUrl, name }: { icon: string; logoUrl: string; name: string }) {
  const Icon = iconOptions.find((option) => option.value === icon)?.icon ?? Database;
  return logoUrl ? (
    // Logo URLs are user-provided and cannot use a fixed next/image remote allowlist.
    // eslint-disable-next-line @next/next/no-img-element
    <img alt="" className="h-full min-h-32 w-full object-cover" src={logoUrl} />
  ) : (
    <span className="grid min-h-32 place-items-center bg-[#1C1C1C] text-[#B7B7B7]" title={name}>
      <Icon className="size-8" />
    </span>
  );
}

function SystemModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string, icon: string, logoUrl: string) => void }) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("database");
  const [logoUrl, setLogoUrl] = useState("");

  return (
    <ModalFrame onClose={onClose} title="Novo Sistema">
      <form onSubmit={(event) => { event.preventDefault(); if (name.trim()) onCreate(name.trim(), icon, logoUrl.trim()); }}>
        <label className="block text-[12px] text-[#B7B7B7]">
          Nome do sistema
          <input autoFocus className="mt-2 h-9 w-full rounded-md border border-[#2D2D2D] bg-[#101010] px-3 text-[13px] text-white outline-none focus:border-[#555]" onChange={(event) => setName(event.target.value)} value={name} />
        </label>
        <div className="mt-4">
          <p className="text-[12px] text-[#B7B7B7]">Icone do sistema</p>
          <div className="mt-2 flex gap-2">
            {iconOptions.map((option) => <button className={cn("grid size-9 place-items-center rounded-md border border-[#2D2D2D] text-[#8A8A8A] hover:bg-[#1C1C1C]", icon === option.value && "border-[#666] bg-[#1C1C1C] text-white")} key={option.value} onClick={() => setIcon(option.value)} type="button"><option.icon className="size-4" /></button>)}
          </div>
        </div>
        <label className="mt-4 block text-[12px] text-[#B7B7B7]">
          URL de logo personalizada <span className="text-[#666]">(opcional)</span>
          <input className="mt-2 h-9 w-full rounded-md border border-[#2D2D2D] bg-[#101010] px-3 text-[13px] text-white outline-none focus:border-[#555]" onChange={(event) => setLogoUrl(event.target.value)} placeholder="https://..." type="url" value={logoUrl} />
        </label>
        <div className="mt-4 flex items-center gap-3 rounded-md border border-[#252525] bg-[#101010] px-3 py-3">
          <SystemLogo className="size-16" icon={icon} logoUrl={logoUrl} name={name || "Preview"} />
          <span><span className="block text-[11px] text-[#666]">Preview</span><span className="mt-1 block text-[13px] text-white">{name || "Nome do sistema"}</span></span>
        </div>
        <ModalActions disabled={!name.trim()} onClose={onClose} />
      </form>
    </ModalFrame>
  );
}

function FolderModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string) => void }) {
  const [name, setName] = useState("");
  return (
    <ModalFrame onClose={onClose} title="Nova pasta">
      <form onSubmit={(event: FormEvent) => { event.preventDefault(); if (name.trim()) onCreate(name.trim()); }}>
        <label className="block text-[12px] text-[#B7B7B7]">
          Nome da pasta
          <input autoFocus className="mt-2 h-9 w-full rounded-md border border-[#2D2D2D] bg-[#101010] px-3 text-[13px] text-white outline-none focus:border-[#555]" onChange={(event: ChangeEvent<HTMLInputElement>) => setName(event.target.value)} value={name} />
        </label>
        <ModalActions disabled={!name.trim()} onClose={onClose} />
      </form>
    </ModalFrame>
  );
}

function FileModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string, type: CreatableFileType, content: string) => void }) {
  const [name, setName] = useState("");
  const [type, setType] = useState<CreatableFileType>("text");
  const [content, setContent] = useState("");

  return (
    <ModalFrame onClose={onClose} title="Novo arquivo">
      <form onSubmit={(event) => { event.preventDefault(); if (name.trim()) onCreate(name.trim(), type, content); }}>
        <label className="block text-[12px] text-[#B7B7B7]">
          Nome do arquivo
          <input autoFocus className="mt-2 h-9 w-full rounded-md border border-[#2D2D2D] bg-[#101010] px-3 text-[13px] text-white outline-none focus:border-[#555]" onChange={(event) => setName(event.target.value)} placeholder="Nome do arquivo" value={name} />
        </label>
        <div className="mt-4">
          <p className="text-[12px] text-[#B7B7B7]">Tipo do arquivo</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {creatableFileTypes.map((item) => (
              <button className={cn("h-9 rounded-md border border-[#2D2D2D] text-[12px] text-[#8A8A8A] hover:bg-[#1C1C1C]", type === item.value && "border-[#666] bg-[#1C1C1C] text-white")} key={item.value} onClick={() => setType(item.value)} type="button">
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <label className="mt-4 block text-[12px] text-[#B7B7B7]">
          Conteudo
          <textarea className="mt-2 min-h-36 w-full resize-y rounded-md border border-[#2D2D2D] bg-[#101010] px-3 py-2 text-[13px] leading-6 text-white outline-none focus:border-[#555]" onChange={(event) => setContent(event.target.value)} placeholder="Escreva o conteudo do arquivo..." value={content} />
        </label>
        <ModalActions disabled={!name.trim()} onClose={onClose} />
      </form>
    </ModalFrame>
  );
}

function ModalFrame({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-4" onMouseDown={onClose}>
      <div className="w-full max-w-md rounded-md border border-[#2D2D2D] bg-[#141414] p-4 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-[15px] font-medium text-white">{title}</h2><button className="text-[#777] hover:text-white" onClick={onClose} type="button"><X className="size-4" /></button></div>
        {children}
      </div>
    </div>
  );
}

function ModalActions({ disabled, onClose }: { disabled: boolean; onClose: () => void }) {
  return (
    <div className="mt-5 flex justify-end gap-2">
      <Button onClick={onClose} size="sm" type="button" variant="ghost">Cancelar</Button>
      <Button disabled={disabled} size="sm" type="submit" variant="create">Criar</Button>
    </div>
  );
}

function toSlug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "sistema";
}

function isPreviewableImage(mimeType: string, name: string) {
  return mimeType.startsWith("image/") || /\.(avif|bmp|gif|ico|jpe?g|png|svg|webp)$/i.test(name);
}

function mimeTypeFromName(name: string) {
  if (/\.ico$/i.test(name)) return "image/x-icon";
  if (/\.svg$/i.test(name)) return "image/svg+xml";
  return "application/octet-stream";
}

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
