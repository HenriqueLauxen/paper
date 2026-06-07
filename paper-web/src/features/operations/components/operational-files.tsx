import { Download, Eye } from "lucide-react";

import { PdfPreviewThumb, SectionHeading } from "@/features/documents/components/view-primitives";
import { fileUrl } from "@/features/files/api/files.api";
import type { FileEntry } from "@/features/operations/types";
import { formatDate } from "@/lib/utils/format-date";
import { formatFileSize } from "@/lib/utils/format-file-size";

export function OperationalFilesView({ entries, onPreview }: { entries: FileEntry[]; onPreview: (entry: FileEntry) => void }) {
  return (
    <section className="border-t border-[#252525] pt-6">
      <SectionHeading eyebrow="Arquivos" title="Lista de arquivos" />
      <div className="mt-4 divide-y divide-[#252525] rounded-md border border-[#252525]">
        {entries.length === 0 ? <p className="px-3 py-3 text-[13px] text-[#8A8A8A]">Nenhum arquivo encontrado.</p> : null}
        {entries.map((entry) => (
          <div className="grid gap-3 px-3 py-3 md:grid-cols-[78px_1fr_auto]" key={`${entry.file.documentId}-${entry.file.id}`}>
            <PdfPreviewThumb />
            <div className="min-w-0 py-1">
              <p className="truncate text-[14px] font-medium text-white">{entry.file.originalName}</p>
              <p className="mt-1 text-[12px] text-[#8A8A8A]">{entry.author} - {formatDate(entry.file.createdAt)}</p>
              <p className="mt-1 truncate text-[12px] text-[#666]">{entry.documentTitle} - {formatFileSize(entry.file.size)}</p>
            </div>
            <div className="flex items-center gap-1.5 md:justify-end">
              <a className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white" href={fileUrl(entry.file.id)}><Download className="size-3.5" />Download</a>
              <button className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white" onClick={() => onPreview(entry)} type="button"><Eye className="size-3.5" />Visualizar</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
