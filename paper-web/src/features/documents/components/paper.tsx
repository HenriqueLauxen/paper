"use client";

import { ChangeEvent, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { AppLayout } from "@/components/layout/app-layout";
import { PageLoadingView } from "@/components/layout/page-loading-view";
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
import { CategoryView } from "@/features/documents/components/category-view";
import { DocumentView } from "@/features/documents/components/document";
import { HomeView } from "@/features/documents/components/home";
import { IntegrationDocumentView } from "@/features/documents/components/integration-document";
import { FileViewer } from "@/features/files/components/file-viewer";
import type { DocumentCategory, DocumentPayload, PaperDocument } from "@/features/documents/types/document.types";
import type { PaperFile } from "@/features/files/types/file.types";
import { pathToView, type SidebarState, type View, viewToPath } from "@/constants/navigation";
import { emptyPayload, toPayload } from "@/features/documents/utils/document-payload";
import { OperationalView } from "@/features/operations/components/operational";
import { UsersView } from "@/features/users/components/users";
import { SystemsView } from "@/features/systems/components/systems-view";
import {
  checkApiPageStatuses,
  initialApiPageStatuses,
  type ApiPageStatus,
} from "@/features/system/api/system-status.api";

export function PaperApp() {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarState, setSidebarState] = useState<SidebarState>("expanded");
  const view = useMemo(() => pathToView(pathname), [pathname]);
  const [documents, setDocuments] = useState<PaperDocument[]>([]);
  const [activeDocument, setActiveDocument] = useState<PaperDocument | null>(null);
  const [files, setFiles] = useState<PaperFile[]>([]);
  const [mode, setMode] = useState<"viewer" | "edit">("viewer");
  const [draft, setDraft] = useState<DocumentPayload>(emptyPayload("API"));
  const [search, setSearch] = useState("");
  const [textPreview, setTextPreview] = useState("");
  const [isDocumentsLoading, setIsDocumentsLoading] = useState(true);
  const [isDocumentLoading, setIsDocumentLoading] = useState(false);
  const [isTextPreviewLoading, setIsTextPreviewLoading] = useState(false);
  const [, setError] = useState("");
  const [apiStatuses, setApiStatuses] = useState<ApiPageStatus[]>(initialApiPageStatuses);
  const [isRefreshingApiStatuses, setIsRefreshingApiStatuses] = useState(true);
  const [lastApiCheckAt, setLastApiCheckAt] = useState<Date | null>(null);
  const activeFile = view.type === "file" ? files.find(({ id }) => id === view.fileId) ?? null : null;
  const isSystemOffline = apiStatuses.some(({ status }) => status === "offline");
  const isViewLoading =
    (view.type === "home" && lastApiCheckAt === null) ||
    (view.type === "category" && isDocumentsLoading) ||
    (view.type === "document" && isDocumentLoading) ||
    (view.type === "file" && (!activeFile || (activeFile.mimeType.includes("text") && isTextPreviewLoading))) ||
    (view.type === "operational" && view.page === "files" && isDocumentsLoading);

  const refreshApiStatuses = useCallback(async () => {
    setIsRefreshingApiStatuses(true);
    const statuses = await checkApiPageStatuses();
    setApiStatuses(statuses);
    setLastApiCheckAt(new Date());
    setIsRefreshingApiStatuses(false);
  }, []);

  const navigate = useCallback((nextView: View) => {
    const nextPath = viewToPath(nextView);
    if (nextPath === pathname) return;

    setSearch("");
    if (nextView.type === "document") {
      setActiveDocument(null);
      setIsDocumentLoading(true);
    }
    if (nextView.type === "category" || (nextView.type === "operational" && nextView.page === "files")) {
      setIsDocumentsLoading(true);
    }
    if (nextView.type === "file") {
      setTextPreview("");
      setIsDocumentLoading(true);
    }
    router.push(nextPath);
  }, [pathname, router]);

  const breadcrumb = useMemo(() => {
    if (view.type === "home") return [{ label: "Home" }];
    if (view.type === "category") {
      return [
        { label: "Home", onClick: () => navigate({ type: "home" }) },
        { label: "Documentação", onClick: () => navigate({ type: "home" }) },
        { label: view.category },
      ];
    }
    if (view.type === "document") {
      return [
        { label: "Home", onClick: () => navigate({ type: "home" }) },
        {
          label: "Documentação",
          onClick: () => activeDocument && navigate({ type: "category", category: activeDocument.category }),
        },
        {
          label: activeDocument?.category ?? "Documento",
          onClick: () => activeDocument && navigate({ type: "category", category: activeDocument.category }),
        },
        { label: activeDocument?.title ?? "Carregando" },
      ];
    }
    if (view.type === "file") {
      return [
        { label: "Home", onClick: () => navigate({ type: "home" }) },
        { label: "Arquivo", onClick: () => navigate({ type: "document", id: view.documentId }) },
        { label: activeFile?.originalName ?? "Arquivo" },
      ];
    }
    if (view.type === "system") {
      return [
        { label: "Home", onClick: () => navigate({ type: "home" }) },
        { label: "Sistemas", onClick: () => navigate({ type: "category", category: "Sistemas" }) },
        { label: view.slug },
      ];
    }
    return [
      { label: "Home", onClick: () => navigate({ type: "home" }) },
      { label: view.page === "users" ? "Usuarios" : view.page },
    ];
  }, [activeDocument, activeFile, navigate, view]);

  useEffect(() => {
    void loadDocuments();
  }, []);

  useEffect(() => {
    const checkStatuses = () => {
      void checkApiPageStatuses().then((statuses) => {
        setApiStatuses(statuses);
        setLastApiCheckAt(new Date());
        setIsRefreshingApiStatuses(false);
      });
    };

    checkStatuses();
    const interval = window.setInterval(checkStatuses, 30000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (view.type === "category") void loadDocuments(view.category, search);
    if (view.type === "home") void loadDocuments();
    if (view.type === "operational" && view.page === "files") void loadDocuments();
  }, [search, view]);

  useEffect(() => {
    if (view.type !== "document") return;

    void loadDocument(view.id);
  }, [view]);

  useEffect(() => {
    if (view.type !== "file") return;

    void loadDocument(view.documentId);
  }, [view]);

  useEffect(() => {
    if (view.type !== "file" || !activeFile?.mimeType.includes("text")) return;

    void loadTextPreview(activeFile.id);
  }, [activeFile, view]);

  async function loadDocuments(category?: DocumentCategory, searchTerm?: string) {
    setIsDocumentsLoading(true);
    setError("");

    try {
      setDocuments(await listDocuments({ category, search: searchTerm }));
    } catch {
      setError("Nao foi possivel conectar na API. Verifique se o backend esta rodando.");
    } finally {
      setIsDocumentsLoading(false);
    }
  }

  async function loadDocument(id: string) {
    setIsDocumentLoading(true);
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
      setIsDocumentLoading(false);
    }
  }

  async function loadTextPreview(fileId: string) {
    setIsTextPreviewLoading(true);

    try {
      const response = await fetch(fileTextUrl(fileId));
      setTextPreview(await response.text());
    } catch {
      setTextPreview("Nao foi possivel carregar o texto.");
    } finally {
      setIsTextPreviewLoading(false);
    }
  }

  async function handleCreate(category: DocumentCategory) {
    setError("");

    try {
      const document = await createDocument(emptyPayload(category));
      navigate({ type: "document", id: document.id });
      setMode("edit");
    } catch {
      setError("Nao foi possivel criar o documento. Verifique se o backend esta rodando.");
    }
  }

  async function handleSave() {
    if (!activeDocument) return;

    setError("");

    try {
      const updated = await updateDocument(activeDocument.id, draft);
      setActiveDocument({ ...updated, files });
      setMode("viewer");
      await loadDocuments(updated.category, search);
    } catch {
      setError("Nao foi possivel salvar o documento. Verifique se o backend esta rodando.");
    }
  }

  async function handleDelete() {
    if (!activeDocument) return;
    if (!window.confirm("Apagar este documento?")) return;

    setError("");

    try {
      const category = activeDocument.category;
      await deleteDocument(activeDocument.id);
      setActiveDocument(null);
      navigate({ type: "category", category });
    } catch {
      setError("Nao foi possivel apagar o documento. Verifique se o backend esta rodando.");
    }
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    if (!activeDocument || !event.target.files?.[0]) return;

    setError("");

    try {
      const uploaded = await uploadDocumentFile(activeDocument.id, event.target.files[0]);
      setFiles((current) => [uploaded, ...current]);
      event.target.value = "";
    } catch {
      setError("Nao foi possivel enviar o arquivo. Verifique se o backend esta rodando.");
    }
  }

  async function handleDeleteFile(id: string) {
    setError("");

    try {
      await deleteStoredFile(id);
      setFiles((current) => current.filter((file) => file.id !== id));
    } catch {
      setError("Nao foi possivel apagar o arquivo. Verifique se o backend esta rodando.");
    }
  }

  return (
    <AppLayout
      breadcrumb={breadcrumb}
      isSystemOffline={view.type !== "home" && isSystemOffline}
      onNavigate={navigate}
      onToggleSidebar={() =>
        setSidebarState((current) => (current === "expanded" ? "collapsed" : "expanded"))
      }
      sidebarState={sidebarState}
      view={view}
    >
          {isViewLoading ? <PageLoadingView view={view} /> : null}
          {!isViewLoading && view.type === "home" ? (
            <HomeView
              apiStatuses={apiStatuses}
              isRefreshingApiStatuses={isRefreshingApiStatuses}
              lastApiCheckAt={lastApiCheckAt}
              onRefreshApiStatuses={() => void refreshApiStatuses()}
            />
          ) : null}
          {!isViewLoading && view.type === "category" ? (
            <CategoryView
              category={view.category}
              documents={documents}
              isLoading={isDocumentsLoading}
              onCreate={() => void handleCreate(view.category)}
              onOpenDocument={(id) => navigate({ type: "document", id })}
              onOpenSystem={(slug) => navigate({ type: "system", slug })}
              onSearch={setSearch}
              search={search}
            />
          ) : null}
          {!isViewLoading && view.type === "document" ? (
            activeDocument?.category === "Integracão" ? (
              <IntegrationDocumentView document={activeDocument} isLoading={isDocumentLoading} />
            ) : (
              <DocumentView
                document={activeDocument}
                draft={draft}
                files={files}
                isLoading={isDocumentLoading}
                mode={mode}
                onCancel={() => {
                  if (activeDocument) setDraft(toPayload(activeDocument));
                  setMode("viewer");
                }}
                onDelete={() => void handleDelete()}
                onDeleteFile={(id) => void handleDeleteFile(id)}
                onModeChange={setMode}
                onOpenFile={(file) => {
                  navigate({ type: "file", fileId: file.id, documentId: activeDocument?.id ?? "" });
                }}
                onSave={() => void handleSave()}
                onUpdateDraft={setDraft}
                onUpload={handleUpload}
              />
            )
          ) : null}
          {!isViewLoading && view.type === "file" && activeFile ? (
            <FileViewer
              file={activeFile}
              onBack={() => navigate({ type: "document", id: view.documentId })}
              textPreview={textPreview}
            />
          ) : null}
          {!isViewLoading && view.type === "operational" && view.page === "users" ? <UsersView /> : null}
          {!isViewLoading && view.type === "operational" && view.page !== "users" ? (
            <OperationalView documents={documents} page={view.page} sidebarState={sidebarState} />
          ) : null}
          {!isViewLoading && view.type === "system" ? (
            <SystemsView activeSlug={view.slug} key={view.slug} onOpenSystem={(slug) => navigate({ type: "system", slug })} />
          ) : null}
    </AppLayout>
  );
}



