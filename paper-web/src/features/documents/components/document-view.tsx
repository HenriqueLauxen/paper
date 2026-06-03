import type { ChangeEvent } from "react";
import { Save, Trash2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { categories } from "@/constants/categories";
import { SectionHeading } from "@/features/documents/components/view-primitives";
import type { DocumentCategory, DocumentPayload, PaperDocument } from "@/features/documents/types/document.types";
import { FileList } from "@/features/files/components/file-list";
import type { PaperFile } from "@/features/files/types/file.types";
import { FlowViewer } from "@/features/flows/components/flow-viewer";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format-date";

export function DocumentView({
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
  if (isLoading || !document) return <p className="mt-4 text-[13px] text-[#8A8A8A]">Carregando documento...</p>;

  const current = mode === "edit" ? draft : toPayload(document);

  return (
    <>
      <section className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2.5 text-[11px] text-[#8A8A8A]">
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
              className="mb-3 w-full bg-transparent text-[30px] font-semibold leading-tight text-white outline-none focus:bg-[#111]"
              onChange={(event) => onUpdateDraft({ ...draft, title: event.target.value })}
              value={draft.title}
            />
          ) : (
            <h1 className="mb-3 text-[30px] font-semibold leading-tight tracking-normal text-white">{document.title}</h1>
          )}

          {mode === "edit" ? (
            <textarea
              className="min-h-20 w-full resize-y bg-transparent text-[14px] leading-6 text-[#B7B7B7] outline outline-1 outline-[#252525] focus:bg-[#111] focus:outline-[#6EA8FF]"
              onChange={(event) => onUpdateDraft({ ...draft, description: event.target.value })}
              value={draft.description}
            />
          ) : (
            <p className="max-w-xl text-[14px] leading-6 text-[#B7B7B7]">{document.description}</p>
          )}

          <div className="mt-4 flex flex-wrap gap-1.5">
            {mode === "edit" ? (
              <input
                className="w-full max-w-lg rounded-md border border-[#252525] bg-transparent px-2 py-1.5 text-[13px] text-white outline-none focus:border-[#6EA8FF]"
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
                <span className="rounded-md border border-[#252525] px-2 py-0.5 text-[11px] text-[#8A8A8A]" key={tag}>
                  {tag}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="flex items-start justify-start gap-2 lg:justify-end">
          <div className="inline-flex rounded-md border border-[#252525] p-0.5">
            {(["viewer", "edit"] as const).map((item) => (
              <button
                className={cn(
                  "h-6 rounded-[4px] px-2.5 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white",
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
        <section className="border-t border-[#252525] pt-6">
          <div className="grid gap-3 md:grid-cols-[150px_1fr]">
            <label className="text-[13px] text-[#8A8A8A]">Categoria</label>
            <select
              className="max-w-xs rounded-md border border-[#252525] bg-[#101010] px-2 py-1.5 text-[13px] text-white outline-none"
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

      <section className="border-t border-[#252525] pt-6">
        <SectionHeading eyebrow="Conteudo" title="Detalhes operacionais" />
        {mode === "edit" ? (
          <textarea
            className="mt-4 min-h-64 w-full resize-y rounded-md border border-[#252525] bg-transparent p-3 text-[13px] leading-6 text-[#D7D7D7] outline-none focus:border-[#6EA8FF] focus:bg-[#111]"
            onChange={(event) => onUpdateDraft({ ...draft, content: event.target.value })}
            value={current.content}
          />
        ) : (
          <div className="mt-4 max-w-3xl whitespace-pre-wrap text-[13px] leading-6 text-[#D7D7D7]">{document.content}</div>
        )}

        {mode === "edit" ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button className="h-7 bg-[#6EA8FF] text-[#06111F] hover:bg-[#8CBCFF]" onClick={onSave}>
              <Save className="size-3.5" />
              Salvar
            </Button>
            <Button className="h-7 border-[#252525] text-[#8A8A8A] hover:bg-[#1C1C1C] hover:text-white" onClick={onCancel} variant="outline">
              Cancelar
            </Button>
            <Button className="h-7 text-red-300 hover:bg-red-950/40 hover:text-red-100" onClick={onDelete} variant="ghost">
              <Trash2 className="size-3.5" />
              Apagar
            </Button>
          </div>
        ) : null}
      </section>

      <section className="border-t border-[#252525] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading eyebrow="Arquivos" title="Anexos vinculados" />
          <label className="inline-flex h-7 cursor-pointer items-center gap-2 rounded-md border border-[#252525] px-2.5 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white">
            <Upload className="size-3.5" />
            Upload
            <input accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg,.txt" className="sr-only" onChange={onUpload} type="file" />
          </label>
        </div>
        <FileList files={files} onDelete={onDeleteFile} onOpen={onOpenFile} />
      </section>

      <section className="border-t border-[#252525] pt-6">
        <SectionHeading eyebrow="Fluxos" title="Fluxo relacionado" />
        <FlowViewer />
      </section>
    </>
  );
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
