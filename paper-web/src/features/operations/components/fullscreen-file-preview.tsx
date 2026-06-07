import { X } from "lucide-react";

import { PdfPreviewThumb } from "@/features/documents/components/view-primitives";
import { fileUrl } from "@/features/files/api/files.api";
import type { FileEntry } from "@/features/operations/types";
import { formatDate } from "@/lib/utils/format-date";

export function FullscreenFilePreview({ entry, onClose }: { entry: FileEntry; onClose: () => void }) {
  const url = fileUrl(entry.file.id);
  const isPdf = entry.file.mimeType.includes("pdf");
  const isImage = entry.file.mimeType.startsWith("image/");

  return (
    <div className="fixed inset-0 z-[100] bg-[#0D0D0D] text-white">
      <div className="flex h-11 items-center justify-between border-b border-[#252525] px-4">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-white">{entry.file.originalName}</p>
          <p className="truncate text-[11px] text-[#777]">{entry.author} - {formatDate(entry.file.createdAt)}</p>
        </div>
        <button aria-label="Fechar visualizacão" className="grid size-8 place-items-center rounded-md text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white" onClick={onClose} type="button">
          <X className="size-4" />
        </button>
      </div>
      <div className="grid h-[calc(100vh-44px)] lg:grid-cols-[260px_1fr]">
        <aside className="border-b border-[#252525] p-4 lg:border-b-0 lg:border-r">
          <PdfPreviewThumb className="h-44 w-32" />
          <div className="mt-4 space-y-3">
            <div><p className="text-[11px] text-[#666]">Titulo</p><p className="mt-1 text-[13px] text-white">{entry.file.originalName}</p></div>
            <div><p className="text-[11px] text-[#666]">Autor</p><p className="mt-1 text-[13px] text-white">{entry.author}</p></div>
            <div><p className="text-[11px] text-[#666]">Datas</p><p className="mt-1 text-[13px] text-white">{formatDate(entry.file.createdAt)}</p><p className="mt-1 text-[12px] text-[#8A8A8A]">Documento atualizado em {formatDate(entry.updatedAt)}</p></div>
          </div>
        </aside>
        <main className="min-h-0 overflow-hidden bg-[#101010] p-4">
          <div className="h-full overflow-hidden rounded-md border border-[#252525] bg-white">
            {isPdf || isImage ? (
              <iframe className="h-full w-full bg-white" src={url} title={entry.file.originalName} />
            ) : (
              <div className="flex h-full items-center justify-center bg-[#101010] p-6 text-center">
                <div>
                  <PdfPreviewThumb className="mx-auto h-52 w-40" />
                  <p className="mt-5 text-[14px] text-white">Preview embutido indisponivel para este tipo de arquivo.</p>
                  <a className="mt-3 inline-flex text-[13px] text-[#6EA8FF] hover:text-[#8CBCFF]" href={url}>Baixar arquivo</a>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
