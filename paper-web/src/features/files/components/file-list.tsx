import { FileText, ImageIcon } from "lucide-react";

import type { PaperFile } from "@/features/files/types/file.types";
import { formatDate } from "@/lib/utils/format-date";
import { formatFileSize } from "@/lib/utils/format-file-size";

export function FileList({
  files,
  onDelete,
  onOpen,
}: {
  files: PaperFile[];
  onDelete: (id: string) => void;
  onOpen: (file: PaperFile) => void;
}) {
  return (
    <div className="mt-5 divide-y divide-[#252525]">
      {files.length === 0 ? <p className="mt-5 text-sm text-[#8A8A8A]">Nenhum arquivo vinculado.</p> : null}
      {files.map((file) => {
        const Icon = file.mimeType.startsWith("image/") ? ImageIcon : FileText;

        return (
          <div className="grid gap-3 py-4 md:grid-cols-[1fr_110px_130px_90px]" key={file.id}>
            <button className="flex items-center gap-3 text-left" onClick={() => onOpen(file)} type="button">
              <Icon className="size-4 text-[#6EA8FF]" />
              <span>
                <span className="block text-sm text-white">{file.originalName}</span>
                <span className="mt-1 block text-xs text-[#8A8A8A]">{file.mimeType}</span>
              </span>
            </button>
            <span className="text-xs text-[#8A8A8A]">{formatFileSize(file.size)}</span>
            <span className="text-xs text-[#8A8A8A]">{formatDate(file.createdAt)}</span>
            <button className="text-left text-xs text-red-300 hover:text-red-100" onClick={() => onDelete(file.id)} type="button">
              Remover
            </button>
          </div>
        );
      })}
    </div>
  );
}
