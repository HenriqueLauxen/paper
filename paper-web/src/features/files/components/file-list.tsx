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
    <div className="mt-4 divide-y divide-[#252525]">
      {files.length === 0 ? <p className="mt-4 text-[13px] text-[#8A8A8A]">Nenhum arquivo vinculado.</p> : null}
      {files.map((file) => {
        const Icon = file.mimeType.startsWith("image/") ? ImageIcon : FileText;

        return (
          <div className="grid gap-3 rounded-md px-2 py-3 md:grid-cols-[1fr_100px_120px_80px]" key={file.id}>
            <button className="flex items-center gap-2.5 text-left" onClick={() => onOpen(file)} type="button">
              <Icon className="size-3.5 text-[#6EA8FF]" />
              <span>
                <span className="block text-[13.5px] text-white">{file.originalName}</span>
                <span className="mt-0.5 block text-[12px] text-[#8A8A8A]">{file.mimeType}</span>
              </span>
            </button>
            <span className="text-[12px] text-[#8A8A8A]">{formatFileSize(file.size)}</span>
            <span className="text-[12px] text-[#8A8A8A]">{formatDate(file.createdAt)}</span>
            <button className="text-left text-[12px] text-red-300 hover:text-red-100" onClick={() => onDelete(file.id)} type="button">
              Remover
            </button>
          </div>
        );
      })}
    </div>
  );
}
