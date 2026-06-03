"use client";

import { ChangeEvent, useEffect, useMemo, useState } from "react";

import { AppLayout } from "@/components/layout/app-layout";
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
import { CategoryView, IntegrationDocumentView } from "@/features/documents/components/category-view";
import { DocumentView } from "@/features/documents/components/document-view";
import { HomeView } from "@/features/documents/components/home-view";
import { SystemOfflineIndicator } from "@/features/documents/components/view-primitives";
import { FileViewer } from "@/features/files/components/file-viewer";
import type { DocumentCategory, DocumentPayload, PaperDocument } from "@/features/documents/types/document.types";
import type { PaperFile } from "@/features/files/types/file.types";
import { type SidebarState, type View } from "@/constants/navigation";
import { emptyPayload, toPayload } from "@/features/documents/utils/document-payload";
import { OperationalView } from "@/features/operations/components/operational-view";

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
        if (nextView.type === "operational" && nextView.page === "flows") setSidebarState("collapsed");
        setView(nextView);
      }}
      onToggleSidebar={() =>
        setSidebarState((current) => (current === "expanded" ? "collapsed" : "expanded"))
      }
      sidebarState={sidebarState}
      view={view}
    >
          {error ? (
            <SystemOfflineIndicator />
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
            activeDocument?.category === "Integracao" ? (
              <IntegrationDocumentView document={activeDocument} isLoading={isLoading} />
            ) : (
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
            )
          ) : null}
          {view.type === "file" ? (
            <FileViewer
              file={view.file}
              onBack={() => setView({ type: "document", id: view.documentId })}
              textPreview={textPreview}
            />
          ) : null}
          {view.type === "operational" ? <OperationalView documents={documents} page={view.page} /> : null}
    </AppLayout>
  );
}



