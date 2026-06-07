"use client";

import { Children, isValidElement, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileText,
  Folder,
  FolderPlus,
  KeyRound,
  Layers3,
  Plus,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import { getApiWorkspace, runApiWorkspaceAction } from "@/features/apis/api-workspaces.api";
import type {
  ApiCollection,
  ApiCredential,
  ApiFolder,
  ApiHeader,
  ApiItem,
  ApiWorkspace,
  CredentialType,
  HttpMethod,
} from "@/features/apis/types";
import { cn } from "@/lib/utils/cn";

type Modal = "collection" | "credential" | "folder" | "text" | "request" | null;

const rootLocation = "__root__";
const inputClass = "mt-2 h-9 w-full rounded-md border border-[#2D2D2D] bg-[#101010] px-3 text-[13px] text-white outline-none focus:border-[#555]";
const textareaClass = "mt-2 min-h-24 w-full resize-y rounded-md border border-[#2D2D2D] bg-[#101010] px-3 py-2 text-[12px] text-white outline-none focus:border-[#555]";
const credentialLabels: Record<CredentialType, string> = {
  API_KEY: "API key",
  BASIC: "Basic auth",
  BEARER: "Bearer token",
  CUSTOM: "Custom",
  OAUTH2: "OAuth 2.0",
};

export function ApiWorkspaceView() {
  const [workspace, setWorkspace] = useState<ApiWorkspace>({ collections: [], credentials: [] });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [openFolders, setOpenFolders] = useState<string[]>([]);
  const [modal, setModal] = useState<Modal>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const active = workspace.collections.find((collection) => collection.id === activeId);

  useEffect(() => {
    let isMounted = true;

    void getApiWorkspace()
      .then((nextWorkspace) => {
        if (isMounted) setWorkspace(nextWorkspace);
      })
      .catch((err: unknown) => {
        if (isMounted) setError(err instanceof Error ? err.message : "Nao foi possivel carregar APIs.");
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  async function save(action: Parameters<typeof runApiWorkspaceAction>[0], afterSave?: () => void) {
    setIsSaving(true);
    setError("");
    try {
      setWorkspace(await runApiWorkspaceAction(action));
      setModal(null);
      afterSave?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nao foi possivel salvar.");
    } finally {
      setIsSaving(false);
    }
  }

  if (active) {
    return (
      <>
        <section className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <button className="mb-3 inline-flex items-center gap-2 text-[12px] text-[#8A8A8A] hover:text-white" onClick={() => setActiveId(null)} type="button">
              <ArrowLeft className="size-3.5" /> Todas as collections
            </button>
            <h1 className="text-[26px] font-semibold leading-tight tracking-normal">{active.name}</h1>
            <p className="mt-2 text-[13px] text-[#8A8A8A]">{active.description || "Workspace de APIs REST."}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={isSaving} onClick={() => setModal("credential")} size="sm" variant="create"><KeyRound className="size-3.5" /> Credenciais</Button>
            <Button disabled={isSaving} onClick={() => setModal("folder")} size="sm" variant="create"><FolderPlus className="size-3.5" /> Nova pasta</Button>
            <Button disabled={isSaving} onClick={() => setModal("text")} size="sm" variant="create"><FileText className="size-3.5" /> Novo texto</Button>
            <Button disabled={isSaving} onClick={() => setModal("request")} size="sm" variant="create"><FileCode2 className="size-3.5" /> Nova API</Button>
          </div>
        </section>

        <StatusMessage error={error} isLoading={isLoading} />

        <section className="border-t border-[#252525] pt-5">
          {active.folders.length === 0 && active.items.length === 0 ? <EmptyState text="Crie uma API, um texto ou uma pasta para começar." /> : null}
          <div className="space-y-2">
            {active.items.length > 0 ? <RootItems items={active.items} /> : null}
            {active.folders.map((folder) => (
              <FolderRow
                folder={folder}
                key={folder.id}
                onToggle={() => setOpenFolders((current) => current.includes(folder.id) ? current.filter((id) => id !== folder.id) : [...current, folder.id])}
                open={openFolders.includes(folder.id)}
              />
            ))}
          </div>
        </section>

        {modal === "credential" ? <CredentialModal credentials={workspace.credentials} isSaving={isSaving} onClose={() => setModal(null)} onCreate={(name, credentialType, secret) => void save({ credentialType, name, secret, type: "createCredential" })} /> : null}
        {modal === "folder" ? <NameModal isSaving={isSaving} label="Nome da pasta" onClose={() => setModal(null)} onCreate={(name) => void save({ collectionId: active.id, name, type: "createFolder" }, () => setOpenFolders((current) => current))} title="Nova pasta" /> : null}
        {modal === "text" ? <TextModal collection={active} isSaving={isSaving} onClose={() => setModal(null)} onCreate={(folderId, name, content) => void save({ collectionId: active.id, content, folderId, name, type: "createText" })} /> : null}
        {modal === "request" ? <RequestModal collection={active} credentials={workspace.credentials} isSaving={isSaving} onClose={() => setModal(null)} onCreate={(payload) => void save({ ...payload, collectionId: active.id, type: "createRequest" })} /> : null}
      </>
    );
  }

  return (
    <>
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-normal">APIs</h1>
          <p className="mt-2 text-[13px] text-[#8A8A8A]">Organize requests, documentação e credenciais por collection.</p>
        </div>
        <div className="flex gap-2">
          <Button disabled={isSaving} onClick={() => setModal("credential")} size="sm" variant="create"><KeyRound className="size-3.5" /> Credenciais</Button>
          <Button disabled={isSaving} onClick={() => setModal("collection")} size="sm" variant="create"><Plus className="size-3.5" /> Nova collection</Button>
        </div>
      </section>

      <StatusMessage error={error} isLoading={isLoading} />

      <section className="border-t border-[#252525] pt-5">
        {!isLoading && workspace.collections.length === 0 ? <EmptyState text="Nenhuma collection criada ainda." /> : null}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {workspace.collections.map((collection) => (
            <button className="rounded-md border border-[#252525] px-3 py-3 text-left transition-colors hover:bg-[#111]" key={collection.id} onClick={() => setActiveId(collection.id)} type="button">
              <span className="grid size-8 place-items-center rounded-md bg-[#1C1C1C] text-[#B7B7B7]"><Layers3 className="size-4" /></span>
              <span className="mt-3 block text-[13.5px] font-medium text-white">{collection.name}</span>
              <span className="mt-1 line-clamp-2 block text-[12px] leading-5 text-[#8A8A8A]">{collection.description || "Workspace de APIs REST."}</span>
              <span className="mt-2 block text-[11px] text-[#666]">{collection.folders.length} pastas · {countItems(collection)} itens</span>
            </button>
          ))}
        </div>
      </section>

      {modal === "collection" ? <CollectionModal isSaving={isSaving} onClose={() => setModal(null)} onCreate={(name, description) => void save({ description, name, type: "createCollection" })} /> : null}
      {modal === "credential" ? <CredentialModal credentials={workspace.credentials} isSaving={isSaving} onClose={() => setModal(null)} onCreate={(name, credentialType, secret) => void save({ credentialType, name, secret, type: "createCredential" })} /> : null}
    </>
  );
}

function RootItems({ items }: { items: ApiItem[] }) {
  return <div className="divide-y divide-[#252525] rounded-md border border-[#252525]">{items.map((item) => <ItemRow item={item} key={item.id} />)}</div>;
}

function FolderRow({ folder, onToggle, open }: { folder: ApiFolder; onToggle: () => void; open: boolean }) {
  return (
    <div className="rounded-md border border-[#252525]">
      <button className="flex h-10 w-full items-center gap-2 px-3 text-left text-[13px] text-white hover:bg-[#111]" onClick={onToggle} type="button">
        {open ? <ChevronDown className="size-3.5 text-[#777]" /> : <ChevronRight className="size-3.5 text-[#777]" />}
        <Folder className="size-3.5 text-[#777]" />
        <span className="font-medium">{folder.name}</span>
        <span className="ml-auto text-[11px] text-[#666]">{folder.items.length} itens</span>
      </button>
      {open ? <div className="divide-y divide-[#252525] border-t border-[#252525]">{folder.items.length === 0 ? <p className="px-3 py-3 text-[12px] text-[#777]">Pasta vazia.</p> : folder.items.map((item) => <ItemRow item={item} key={item.id} />)}</div> : null}
    </div>
  );
}

function ItemRow({ item }: { item: ApiItem }) {
  const [expanded, setExpanded] = useState(false);
  if (item.type === "text") return <button className="w-full px-3 py-3 text-left hover:bg-[#111]" onClick={() => setExpanded(!expanded)} type="button"><span className="flex items-center gap-2 text-[13px] font-medium text-white"><FileText className="size-3.5 text-[#777]" />{item.name}</span>{expanded ? <p className="mt-3 whitespace-pre-wrap border-t border-[#252525] pt-3 text-[12px] leading-5 text-[#B7B7B7]">{item.content}</p> : null}</button>;
  return (
    <button className="w-full px-3 py-3 text-left hover:bg-[#111]" onClick={() => setExpanded(!expanded)} type="button">
      <span className="flex min-w-0 items-center gap-2"><MethodBadge method={item.method} /><span className="truncate text-[13px] font-medium text-white">{item.name}</span><span className="ml-auto hidden truncate text-[11px] text-[#666] sm:block">{item.url}</span></span>
      {expanded ? <div className="mt-3 space-y-3 border-t border-[#252525] pt-3 text-[12px] text-[#B7B7B7]"><Detail label="URL" value={item.url} /><Detail label="Headers" value={item.headers.map(({ key, value }) => `${key}: ${value}`).join("\n") || "Nenhum"} /><Detail label="Body" value={item.body || "Nenhum"} /></div> : null}
    </button>
  );
}

function MethodBadge({ method }: { method: HttpMethod }) {
  const colors = { DELETE: "text-red-300", GET: "text-emerald-300", POST: "text-blue-300", PUT: "text-amber-300" };
  return <span className={cn("w-12 shrink-0 font-mono text-[11px] font-semibold", colors[method])}>{method}</span>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><p className="mb-1 text-[10px] uppercase tracking-wide text-[#666]">{label}</p><pre className="whitespace-pre-wrap break-all font-mono text-[11px]">{value}</pre></div>;
}

function StatusMessage({ error, isLoading }: { error: string; isLoading: boolean }) {
  if (error) return <p className="mt-4 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-200">{error}</p>;
  if (isLoading) return <p className="mt-4 text-[12px] text-[#8A8A8A]">Carregando APIs...</p>;
  return null;
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-md border border-dashed border-[#333] px-4 py-8 text-center text-[13px] text-[#8A8A8A]">{text}</div>;
}

function ModalFrame({ children, onClose, title, wide }: { children: React.ReactNode; onClose: () => void; title: string; wide?: boolean }) {
  return <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 px-4 py-6" onMouseDown={onClose}><div className={cn("w-full rounded-md border border-[#2D2D2D] bg-[#141414] p-4 shadow-2xl", wide ? "max-w-2xl" : "max-w-md")} onMouseDown={(event) => event.stopPropagation()}><div className="mb-4 flex items-center justify-between"><h2 className="text-[15px] font-medium text-white">{title}</h2><button className="text-[#777] hover:text-white" onClick={onClose} type="button"><X className="size-4" /></button></div>{children}</div></div>;
}

function Actions({ disabled, onClose, text = "Criar" }: { disabled: boolean; onClose: () => void; text?: string }) {
  return <div className="mt-5 flex justify-end gap-2"><Button onClick={onClose} size="sm" type="button" variant="ghost">Cancelar</Button><Button disabled={disabled} size="sm" type="submit" variant="create">{text}</Button></div>;
}

function Field({ children, label }: { children: React.ReactNode; label: string }) {
  return <label className="mt-4 block text-[12px] text-[#B7B7B7] first:mt-0">{label}{children}</label>;
}

function NameModal({ isSaving, label, onClose, onCreate, title }: { isSaving: boolean; label: string; onClose: () => void; onCreate: (name: string) => void; title: string }) {
  const [name, setName] = useState("");
  return <ModalFrame onClose={onClose} title={title}><form onSubmit={(event) => { event.preventDefault(); if (name.trim()) onCreate(name.trim()); }}><Field label={label}><input autoFocus className={inputClass} onChange={(event) => setName(event.target.value)} value={name} /></Field><Actions disabled={isSaving || !name.trim()} onClose={onClose} /></form></ModalFrame>;
}

function CollectionModal({ isSaving, onClose, onCreate }: { isSaving: boolean; onClose: () => void; onCreate: (name: string, description: string) => void }) {
  const [name, setName] = useState(""); const [description, setDescription] = useState("");
  return <ModalFrame onClose={onClose} title="Nova collection"><form onSubmit={(event) => { event.preventDefault(); if (name.trim()) onCreate(name.trim(), description.trim()); }}><Field label="Nome da collection"><input autoFocus className={inputClass} onChange={(event) => setName(event.target.value)} value={name} /></Field><Field label="Descrição"><textarea className={textareaClass} onChange={(event) => setDescription(event.target.value)} value={description} /></Field><Actions disabled={isSaving || !name.trim()} onClose={onClose} /></form></ModalFrame>;
}

function CredentialModal({ credentials, isSaving, onClose, onCreate }: { credentials: ApiCredential[]; isSaving: boolean; onClose: () => void; onCreate: (name: string, type: CredentialType, secret: string) => void }) {
  const [name, setName] = useState(""); const [type, setType] = useState<CredentialType>("BEARER"); const [secret, setSecret] = useState("");
  const options = Object.entries(credentialLabels).map(([value, label]) => ({ label, value }));
  return <ModalFrame onClose={onClose} title="Credenciais"><div className="mb-4 space-y-2">{credentials.length === 0 ? <p className="text-[12px] text-[#777]">Nenhuma credencial cadastrada.</p> : credentials.map((credential) => <div className="flex items-center gap-2 rounded-md border border-[#252525] px-3 py-2" key={credential.id}><KeyRound className="size-3.5 text-[#777]" /><span className="text-[12px] text-white">{credential.name}</span><span className="ml-auto text-[11px] text-[#666]">{credentialLabels[credential.type]}</span></div>)}</div><form className="border-t border-[#252525] pt-4" onSubmit={(event) => { event.preventDefault(); if (name.trim() && secret.trim()) onCreate(name.trim(), type, secret); }}><Field label="Nome"><input className={inputClass} onChange={(event) => setName(event.target.value)} value={name} /></Field><Field label="Tipo"><Dropdown className="mt-2" onValueChange={(nextType) => setType(nextType as CredentialType)} options={options} value={type} /></Field><Field label="Token, chave ou valor"><input className={inputClass} onChange={(event) => setSecret(event.target.value)} type="password" value={secret} /></Field><Actions disabled={isSaving || !name.trim() || !secret.trim()} onClose={onClose} text="Adicionar" /></form></ModalFrame>;
}

function TextModal({ collection, isSaving, onClose, onCreate }: { collection: ApiCollection; isSaving: boolean; onClose: () => void; onCreate: (folderId: string | null, name: string, content: string) => void }) {
  const [locationId, setLocationId] = useState(rootLocation); const [name, setName] = useState(""); const [content, setContent] = useState("");
  return <ModalFrame onClose={onClose} title="Novo arquivo de texto"><form onSubmit={(event) => { event.preventDefault(); if (name.trim()) onCreate(toFolderId(locationId), name.trim(), content); }}><LocationSelect folders={collection.folders} onChange={setLocationId} value={locationId} /><Field label="Nome do arquivo"><input className={inputClass} onChange={(event) => setName(event.target.value)} value={name} /></Field><Field label="Conteúdo"><textarea className={cn(textareaClass, "min-h-40")} onChange={(event) => setContent(event.target.value)} value={content} /></Field><Actions disabled={isSaving || !name.trim()} onClose={onClose} /></form></ModalFrame>;
}

function RequestModal({ collection, credentials, isSaving, onClose, onCreate }: { collection: ApiCollection; credentials: ApiCredential[]; isSaving: boolean; onClose: () => void; onCreate: (payload: { authId: string; body: string; folderId: string | null; headers: ApiHeader[]; method: HttpMethod; name: string; url: string }) => void }) {
  const [locationId, setLocationId] = useState(rootLocation); const [name, setName] = useState(""); const [method, setMethod] = useState<HttpMethod>("GET"); const [url, setUrl] = useState(""); const [body, setBody] = useState(""); const [authId, setAuthId] = useState(""); const [headers, setHeaders] = useState<ApiHeader[]>([{ key: "", value: "" }]); const [curl, setCurl] = useState("");
  const validHeaders = useMemo(() => headers.filter((header) => header.key.trim()), [headers]);
  function importCurl() {
    const parsed = parseCurl(curl); if (!parsed) return;
    setMethod(parsed.method); setUrl(parsed.url); setHeaders(parsed.headers.length ? parsed.headers : [{ key: "", value: "" }]); setBody(parsed.body); if (!name) setName(parsed.name);
  }
  return <ModalFrame onClose={onClose} title="Nova API REST" wide><form onSubmit={(event) => { event.preventDefault(); if (name.trim() && url.trim()) onCreate({ authId, body, folderId: toFolderId(locationId), headers: validHeaders, method, name: name.trim(), url: url.trim() }); }}><Field label="Importar com curl"><div className="flex gap-2"><textarea className={cn(textareaClass, "min-h-20 flex-1")} onChange={(event) => setCurl(event.target.value)} placeholder="curl -X POST https://api.exemplo.com..." value={curl} /><Button className="mt-2 self-start" disabled={!curl.trim()} onClick={importCurl} size="sm" type="button" variant="create">Importar</Button></div></Field><div className="grid gap-3 sm:grid-cols-2"><LocationSelect folders={collection.folders} onChange={setLocationId} value={locationId} /><Field label="Nome"><input className={inputClass} onChange={(event) => setName(event.target.value)} value={name} /></Field></div><div className="grid grid-cols-[110px_1fr] gap-3"><Field label="Método"><SelectControl onChange={(event) => setMethod(event.target.value as HttpMethod)} value={method}>{(["GET", "POST", "PUT", "DELETE"] as HttpMethod[]).map((option) => <option key={option}>{option}</option>)}</SelectControl></Field><Field label="URL"><input className={inputClass} onChange={(event) => setUrl(event.target.value)} placeholder="https://api.exemplo.com/recurso" value={url} /></Field></div><Field label="Autenticação cadastrada"><SelectControl onChange={(event) => setAuthId(event.target.value)} value={authId}><option value="">Sem autenticação</option>{credentials.map((credential) => <option key={credential.id} value={credential.id}>{credential.name} · {credentialLabels[credential.type]}</option>)}</SelectControl></Field><Field label="Headers">{headers.map((header, index) => <div className="mt-2 grid grid-cols-2 gap-2" key={index}><input className={cn(inputClass, "mt-0")} onChange={(event) => setHeaders((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, key: event.target.value } : item))} placeholder="Header" value={header.key} /><input className={cn(inputClass, "mt-0")} onChange={(event) => setHeaders((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, value: event.target.value } : item))} placeholder="Valor" value={header.value} /></div>)}<button className="mt-2 text-[11px] text-[#8A8A8A] hover:text-white" onClick={() => setHeaders((current) => [...current, { key: "", value: "" }])} type="button">+ Adicionar header</button></Field><Field label="Body"><textarea className={cn(textareaClass, "min-h-32 font-mono")} onChange={(event) => setBody(event.target.value)} placeholder='{"chave": "valor"}' value={body} /></Field><Actions disabled={isSaving || !name.trim() || !url.trim()} onClose={onClose} /></form></ModalFrame>;
}

function LocationSelect({ folders, onChange, value }: { folders: ApiFolder[]; onChange: (value: string) => void; value: string }) {
  return <Field label="Local"><Dropdown className="mt-2" onValueChange={onChange} options={[{ label: "Raiz da collection", value: rootLocation }, ...folders.map((folder) => ({ label: folder.name, value: folder.id }))]} value={value} /></Field>;
}

function SelectControl({ children, onChange, value }: { children: React.ReactNode; onChange: (event: { target: { value: string } }) => void; value: string }) {
  const emptyValue = "__empty__";
  const options = Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ children?: React.ReactNode; value?: string }>(child)) return [];
    const optionValue = child.props.value ?? String(child.props.children);
    return [{ label: String(child.props.children), value: optionValue || emptyValue }];
  });

  return <Dropdown className="mt-2" onValueChange={(nextValue) => onChange({ target: { value: nextValue === emptyValue ? "" : nextValue } })} options={options} value={value || emptyValue} />;
}

function countItems(collection: ApiCollection) {
  return collection.items.length + collection.folders.reduce((total, folder) => total + folder.items.length, 0);
}

function toFolderId(locationId: string) {
  return locationId === rootLocation ? null : locationId;
}

function parseCurl(command: string) {
  const normalized = command.replace(/\\\r?\n/g, " ");
  const url = normalized.match(/https?:\/\/[^\s'"]+/)?.[0];
  if (!url) return null;
  const method = (normalized.match(/(?:-X|--request)\s+['"]?(\w+)/)?.[1]?.toUpperCase() ?? (/(?:-d|--data)/.test(normalized) ? "POST" : "GET")) as HttpMethod;
  const headers = [...normalized.matchAll(/(?:-H|--header)\s+(?:'([^']+)'|"([^"]+)")/g)].map((match) => (match[1] ?? match[2]).split(/:\s*(.*)/)).map(([key, value]) => ({ key, value }));
  const body = normalized.match(/(?:-d|--data|--data-raw)\s+(?:'([^']*)'|"([^"]*)")/)?.slice(1).find((value) => value !== undefined) ?? "";
  let resource = "request";
  try {
    resource = new URL(url).pathname.split("/").filter(Boolean).pop() ?? resource;
  } catch {}
  return { body, headers, method: ["GET", "POST", "PUT", "DELETE"].includes(method) ? method : "GET" as HttpMethod, name: `${method} ${resource}`, url };
}
