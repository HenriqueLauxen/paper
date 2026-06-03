"use client";

import { ChangeEvent, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
} from "lucide-react";

import { AppLayout } from "@/components/layout/app-layout";
import { Button } from "@/components/ui/button";
import {
  createDocument,
  deleteDocument,
  getDocument,
  listDocuments,
  updateDocument,
} from "@/features/documents/api/documents.api";
import {
  deleteStoredFile,
  fileTextUrl,
  listDocumentFiles,
  uploadDocumentFile,
} from "@/features/files/api/files.api";
import { DocumentList } from "@/features/documents/components/document-list";
import { FileList } from "@/features/files/components/file-list";
import { FileViewer } from "@/features/files/components/file-viewer";
import type { DocumentCategory, DocumentPayload, PaperDocument } from "@/features/documents/types/document.types";
import type { PaperFile } from "@/features/files/types/file.types";
import { categories, categoryDescriptions } from "@/constants/categories";
import { type OperationalPage, type SidebarState, type View } from "@/constants/navigation";
import { FlowViewer } from "@/features/flows/components/flow-viewer";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format-date";
import { formatFileSize } from "@/lib/utils/format-file-size";

const emptyPayload = (category: DocumentCategory): DocumentPayload => ({
  author: "Henrique",
  category,
  content: "Descreva aqui o conhecimento operacional, passos, impactos e pontos de atencao.",
  description: "Nova documentacao operacional.",
  tags: [],
  title: `Novo documento de ${category}`,
});

export function PaperApp() {
  const [sidebarState, setSidebarState] = useState<SidebarState>("expanded");
  const [view, setView] = useState<View>({ type: "home" });
  const [documents, setDocuments] = useState<PaperDocument[]>([]);
  const [activeDocument, setActiveDocument] = useState<PaperDocument | null>(null);
  const [files, setFiles] = useState<PaperFile[]>([]);
  const [mode, setMode] = useState<"viewer" | "edit">("viewer");
  const [draft, setDraft] = useState<DocumentPayload>(emptyPayload("API"));
  const [search, setSearch] = useState("");
  const [textPreview, setTextPreview] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const breadcrumb = useMemo(() => {
    if (view.type === "home") return [{ label: "Home" }];
    if (view.type === "category") {
      return [
        { label: "Home", onClick: () => setView({ type: "home" }) },
        { label: "Documentacao", onClick: () => setView({ type: "home" }) },
        { label: view.category },
      ];
    }
    if (view.type === "document") {
      return [
        { label: "Home", onClick: () => setView({ type: "home" }) },
        {
          label: "Documentacao",
          onClick: () => activeDocument && setView({ type: "category", category: activeDocument.category }),
        },
        {
          label: activeDocument?.category ?? "Documento",
          onClick: () => activeDocument && setView({ type: "category", category: activeDocument.category }),
        },
        { label: activeDocument?.title ?? "Carregando" },
      ];
    }
    if (view.type === "file") {
      return [
        { label: "Home", onClick: () => setView({ type: "home" }) },
        { label: "Arquivo", onClick: () => setView({ type: "document", id: view.documentId }) },
        { label: view.file.originalName },
      ];
    }
    return [
      { label: "Home", onClick: () => setView({ type: "home" }) },
      { label: view.page },
    ];
  }, [activeDocument, view]);

  useEffect(() => {
    void loadDocuments();
  }, []);

  useEffect(() => {
    if (view.type === "category") void loadDocuments(view.category, search);
    if (view.type === "home") void loadDocuments();
  }, [search, view]);

  useEffect(() => {
    if (view.type !== "document") return;

    void loadDocument(view.id);
  }, [view]);

  useEffect(() => {
    if (view.type !== "file" || !view.file.mimeType.includes("text")) return;

    fetch(fileTextUrl(view.file.id))
      .then((response) => response.text())
      .then(setTextPreview)
      .catch(() => setTextPreview("Nao foi possivel carregar o texto."));
  }, [view]);

  async function loadDocuments(category?: DocumentCategory, searchTerm?: string) {
    setIsLoading(true);
    setError("");

    try {
      setDocuments(await listDocuments({ category, search: searchTerm }));
    } catch {
      setError("Nao foi possivel conectar na API. Verifique se o backend esta rodando.");
    } finally {
      setIsLoading(false);
    }
  }

  async function loadDocument(id: string) {
    setIsLoading(true);
    setError("");

    try {
      const document = await getDocument(id);
      setActiveDocument(document);
      setDraft(toPayload(document));
      setFiles(document.files ?? (await listDocumentFiles(id)));
      setMode("viewer");
    } catch {
      setError("Documento nao encontrado ou API indisponivel.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreate(category: DocumentCategory) {
    const document = await createDocument(emptyPayload(category));
    setView({ type: "document", id: document.id });
    setMode("edit");
  }

  async function handleSave() {
    if (!activeDocument) return;

    const updated = await updateDocument(activeDocument.id, draft);
    setActiveDocument({ ...updated, files });
    setMode("viewer");
    await loadDocuments(updated.category, search);
  }

  async function handleDelete() {
    if (!activeDocument) return;
    if (!window.confirm("Apagar este documento?")) return;

    const category = activeDocument.category;
    await deleteDocument(activeDocument.id);
    setActiveDocument(null);
    setView({ type: "category", category });
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    if (!activeDocument || !event.target.files?.[0]) return;

    const uploaded = await uploadDocumentFile(activeDocument.id, event.target.files[0]);
    setFiles((current) => [uploaded, ...current]);
    event.target.value = "";
  }

  async function handleDeleteFile(id: string) {
    await deleteStoredFile(id);
    setFiles((current) => current.filter((file) => file.id !== id));
  }

  return (
    <AppLayout
      breadcrumb={breadcrumb}
      onNavigate={(nextView) => {
        setSearch("");
        setView(nextView);
      }}
      onToggleSidebar={() =>
        setSidebarState((current) => (current === "expanded" ? "collapsed" : "expanded"))
      }
      sidebarState={sidebarState}
      view={view}
    >
          {error ? (
            <div className="border border-[#252525] bg-[#111] px-4 py-3 text-sm text-[#FCA5A5]">{error}</div>
          ) : null}
          {view.type === "home" ? (
            <HomeView
              documents={documents}
              files={documents.flatMap((document) => document.files ?? [])}
              isLoading={isLoading}
              onCreate={handleCreate}
              onOpenCategory={(category) => setView({ type: "category", category })}
              onOpenDocument={(id) => setView({ type: "document", id })}
            />
          ) : null}
          {view.type === "category" ? (
            <CategoryView
              category={view.category}
              documents={documents}
              isLoading={isLoading}
              onCreate={() => void handleCreate(view.category)}
              onOpenDocument={(id) => setView({ type: "document", id })}
              onSearch={setSearch}
              search={search}
            />
          ) : null}
          {view.type === "document" ? (
            <DocumentView
              document={activeDocument}
              draft={draft}
              files={files}
              isLoading={isLoading}
              mode={mode}
              onCancel={() => {
                if (activeDocument) setDraft(toPayload(activeDocument));
                setMode("viewer");
              }}
              onDelete={() => void handleDelete()}
              onDeleteFile={(id) => void handleDeleteFile(id)}
              onModeChange={setMode}
              onOpenFile={(file) => {
                setTextPreview("");
                setView({ type: "file", file, documentId: activeDocument?.id ?? "" });
              }}
              onSave={() => void handleSave()}
              onUpdateDraft={setDraft}
              onUpload={handleUpload}
            />
          ) : null}
          {view.type === "file" ? (
            <FileViewer
              file={view.file}
              onBack={() => setView({ type: "document", id: view.documentId })}
              textPreview={textPreview}
            />
          ) : null}
          {view.type === "operational" ? <OperationalView page={view.page} /> : null}
    </AppLayout>
  );
}

function HomeView({
  documents,
  files,
  isLoading,
  onCreate,
  onOpenCategory,
  onOpenDocument,
}: {
  documents: PaperDocument[];
  files: PaperFile[];
  isLoading: boolean;
  onCreate: (category: DocumentCategory) => void;
  onOpenCategory: (category: DocumentCategory) => void;
  onOpenDocument: (id: string) => void;
}) {
  const recentDocuments = documents.slice(0, 5);

  return (
    <>
      <section>
        <p className="text-xs uppercase tracking-wide text-[#666]">Base operacional</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-normal">Paper</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-[#B7B7B7]">
          Centralize APIs, processos, runbooks, arquivos e fluxos criticos em uma base limpa para operacao.
        </p>
      </section>

      <section className="border-t border-[#252525] pt-8">
        <div className="flex items-center justify-between gap-3">
          <SectionHeading eyebrow="Atalhos" title="Categorias principais" />
          <Button className="bg-[#6EA8FF] text-[#06111F] hover:bg-[#8CBCFF]" onClick={() => onCreate("API")}>
            <Plus className="size-4" />
            Novo documento
          </Button>
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <button
              className="border-t border-[#252525] py-4 text-left transition-colors hover:bg-[#111]"
              key={category}
              onClick={() => onOpenCategory(category)}
              type="button"
            >
              <span className="text-sm text-white">{category}</span>
              <span className="mt-2 block text-xs leading-5 text-[#8A8A8A]">{categoryDescriptions[category]}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="border-t border-[#252525] pt-8">
        <SectionHeading eyebrow="Recentes" title="Documentos recentes" />
        <DocumentList documents={recentDocuments} isLoading={isLoading} onOpenDocument={onOpenDocument} />
      </section>

      <section className="border-t border-[#252525] pt-8">
        <SectionHeading eyebrow="Arquivos" title="Ultimos arquivos enviados" />
        <div className="mt-5 divide-y divide-[#252525]">
          {files.length === 0 ? <EmptyText>Nenhum arquivo enviado ainda.</EmptyText> : null}
          {files.slice(0, 5).map((file) => (
            <div className="grid gap-3 py-4 text-sm md:grid-cols-[1fr_120px_140px]" key={file.id}>
              <span className="text-white">{file.originalName}</span>
              <span className="text-[#8A8A8A]">{formatFileSize(file.size)}</span>
              <span className="text-[#8A8A8A]">{formatDate(file.createdAt)}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function CategoryView({
  category,
  documents,
  isLoading,
  onCreate,
  onOpenDocument,
  onSearch,
  search,
}: {
  category: DocumentCategory;
  documents: PaperDocument[];
  isLoading: boolean;
  onCreate: () => void;
  onOpenDocument: (id: string) => void;
  onSearch: (value: string) => void;
  search: string;
}) {
  return (
    <>
      <section className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-xs uppercase tracking-wide text-[#666]">Documentacao</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal">{category}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#B7B7B7]">{categoryDescriptions[category]}</p>
        </div>
        <Button className="bg-[#6EA8FF] text-[#06111F] hover:bg-[#8CBCFF]" onClick={onCreate}>
          <Plus className="size-4" />
          Novo documento
        </Button>
      </section>

      <section className="border-t border-[#252525] pt-6">
        <label className="flex h-10 max-w-xl items-center gap-2 border border-[#252525] bg-[#101010] px-3 text-sm text-[#8A8A8A]">
          <Search className="size-4" />
          <input
            className="min-w-0 flex-1 bg-transparent text-white outline-none placeholder:text-[#666]"
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Buscar por titulo, conteudo ou descricao"
            value={search}
          />
        </label>
        <DocumentList documents={documents} isLoading={isLoading} onOpenDocument={onOpenDocument} />
      </section>
    </>
  );
}

function DocumentView({
  document,
  draft,
  files,
  isLoading,
  mode,
  onCancel,
  onDelete,
  onDeleteFile,
  onModeChange,
  onOpenFile,
  onSave,
  onUpdateDraft,
  onUpload,
}: {
  document: PaperDocument | null;
  draft: DocumentPayload;
  files: PaperFile[];
  isLoading: boolean;
  mode: "viewer" | "edit";
  onCancel: () => void;
  onDelete: () => void;
  onDeleteFile: (id: string) => void;
  onModeChange: (mode: "viewer" | "edit") => void;
  onOpenFile: (file: PaperFile) => void;
  onSave: () => void;
  onUpdateDraft: (draft: DocumentPayload) => void;
  onUpload: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  if (isLoading || !document) return <EmptyText>Carregando documento...</EmptyText>;

  const current = mode === "edit" ? draft : toPayload(document);

  return (
    <>
      <section className="grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          <div className="mb-6 flex flex-wrap items-center gap-3 text-xs text-[#8A8A8A]">
            <span>{document.category}</span>
            <span className="h-1 w-1 rounded-full bg-[#444]" />
            <span>Criado em {formatDate(document.createdAt)}</span>
            <span className="h-1 w-1 rounded-full bg-[#444]" />
            <span>Atualizado em {formatDate(document.updatedAt)}</span>
            <span className="h-1 w-1 rounded-full bg-[#444]" />
            <span>Autor: {document.author}</span>
          </div>

          {mode === "edit" ? (
            <input
              className="mb-4 w-full bg-transparent text-4xl font-semibold leading-tight text-white outline-none focus:bg-[#111]"
              onChange={(event) => onUpdateDraft({ ...draft, title: event.target.value })}
              value={draft.title}
            />
          ) : (
            <h1 className="mb-4 text-4xl font-semibold leading-tight tracking-normal text-white">{document.title}</h1>
          )}

          {mode === "edit" ? (
            <textarea
              className="min-h-20 w-full resize-y bg-transparent text-base leading-7 text-[#B7B7B7] outline outline-1 outline-[#252525] focus:bg-[#111] focus:outline-[#6EA8FF]"
              onChange={(event) => onUpdateDraft({ ...draft, description: event.target.value })}
              value={draft.description}
            />
          ) : (
            <p className="max-w-2xl text-base leading-7 text-[#B7B7B7]">{document.description}</p>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            {mode === "edit" ? (
              <input
                className="w-full max-w-xl border border-[#252525] bg-transparent px-2 py-2 text-sm text-white outline-none focus:border-[#6EA8FF]"
                onChange={(event) =>
                  onUpdateDraft({
                    ...draft,
                    tags: event.target.value
                      .split(",")
                      .map((tag) => tag.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="tags separadas por virgula"
                value={draft.tags.join(", ")}
              />
            ) : (
              document.tags.map((tag) => (
                <span className="rounded-[4px] border border-[#252525] px-2 py-1 text-xs text-[#8A8A8A]" key={tag}>
                  {tag}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="flex items-start justify-start gap-2 lg:justify-end">
          <div className="inline-flex border border-[#252525]">
            {(["viewer", "edit"] as const).map((item) => (
              <button
                className={cn(
                  "h-8 px-3 text-xs text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white",
                  mode === item && "bg-[#1C1C1C] text-white"
                )}
                key={item}
                onClick={() => onModeChange(item)}
                type="button"
              >
                {item === "viewer" ? "Viewer" : "Edit"}
              </button>
            ))}
          </div>
        </div>
      </section>

      {mode === "edit" ? (
        <section className="border-t border-[#252525] pt-8">
          <div className="grid gap-4 md:grid-cols-[180px_1fr]">
            <label className="text-sm text-[#8A8A8A]">Categoria</label>
            <select
              className="max-w-sm border border-[#252525] bg-[#101010] px-2 py-2 text-sm text-white outline-none"
              onChange={(event) => onUpdateDraft({ ...draft, category: event.target.value as DocumentCategory })}
              value={draft.category}
            >
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </div>
        </section>
      ) : null}

      <section className="border-t border-[#252525] pt-8">
        <SectionHeading eyebrow="Conteudo" title="Detalhes operacionais" />
        {mode === "edit" ? (
          <textarea
            className="mt-5 min-h-72 w-full resize-y border border-[#252525] bg-transparent p-3 text-sm leading-7 text-[#D7D7D7] outline-none focus:border-[#6EA8FF] focus:bg-[#111]"
            onChange={(event) => onUpdateDraft({ ...draft, content: event.target.value })}
            value={current.content}
          />
        ) : (
          <div className="mt-5 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-[#D7D7D7]">{document.content}</div>
        )}

        {mode === "edit" ? (
          <div className="mt-5 flex flex-wrap gap-2">
            <Button className="bg-[#6EA8FF] text-[#06111F] hover:bg-[#8CBCFF]" onClick={onSave}>
              <Save className="size-4" />
              Salvar
            </Button>
            <Button className="border-[#252525] text-[#8A8A8A] hover:bg-[#1C1C1C] hover:text-white" onClick={onCancel} variant="outline">
              Cancelar
            </Button>
            <Button className="text-red-300 hover:bg-red-950/40 hover:text-red-100" onClick={onDelete} variant="ghost">
              <Trash2 className="size-4" />
              Apagar
            </Button>
          </div>
        ) : null}
      </section>

      <section className="border-t border-[#252525] pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading eyebrow="Arquivos" title="Anexos vinculados" />
          <label className="inline-flex h-8 cursor-pointer items-center gap-2 border border-[#252525] px-3 text-xs text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white">
            <Upload className="size-4" />
            Upload
            <input accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg,.txt" className="sr-only" onChange={onUpload} type="file" />
          </label>
        </div>
        <FileList files={files} onDelete={onDeleteFile} onOpen={onOpenFile} />
      </section>

      <section className="border-t border-[#252525] pt-8">
        <SectionHeading eyebrow="Fluxos" title="Fluxo relacionado" />
        <FlowViewer />
      </section>
    </>
  );
}

function OperationalView({ page }: { page: OperationalPage }) {
  const title = pageLabel(page);

  return (
    <>
      <section>
        <p className="text-xs uppercase tracking-wide text-[#666]">Operacional</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-normal">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[#8A8A8A]">
          Esta area esta preparada no MVP. Os documentos funcionais ficam nas categorias de documentacao.
        </p>
      </section>
      {page === "flows" ? (
        <section className="border-t border-[#252525] pt-8">
          <SectionHeading eyebrow="Fluxos" title="Exemplo operacional" />
          <FlowViewer />
        </section>
      ) : null}
      {page === "bpmn" ? (
        <section className="border-t border-[#252525] pt-8 text-sm leading-7 text-[#8A8A8A]">
          Upload de BPMN ou imagem relacionada fica registrado como preparacao de arquitetura no MVP.
        </section>
      ) : null}
    </>
  );
}

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-[#666]">{eyebrow}</p>
      <h2 className="mt-2 text-lg font-medium text-white">{title}</h2>
    </div>
  );
}

function EmptyText({ children }: { children: React.ReactNode }) {
  return <p className="mt-5 text-sm text-[#8A8A8A]">{children}</p>;
}

function toPayload(document: PaperDocument): DocumentPayload {
  return {
    author: document.author,
    category: document.category,
    content: document.content,
    description: document.description,
    tags: Array.isArray(document.tags) ? document.tags : [],
    title: document.title,
  };
}

function pageLabel(page: string) {
  const labels: Record<string, string> = {
    bpmn: "BPMN",
    files: "Arquivos",
    flows: "Fluxos",
    incidents: "Incidentes",
    search: "Busca",
    settings: "Configuracoes",
    users: "Usuarios",
  };

  return labels[page] ?? page;
}
