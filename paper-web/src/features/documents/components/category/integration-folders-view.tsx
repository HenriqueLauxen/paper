import { Folder, FolderPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/features/documents/components/view-primitives";
import type { IntegrationFolder } from "@/features/documents/types/category.types";
import type { PaperDocument } from "@/features/documents/types/document.types";
import { formatDate } from "@/lib/utils/format-date";

export function IntegrationFoldersView({ documents, folders, onCreateFolder, onOpenDocument }: {
  documents: PaperDocument[];
  folders: IntegrationFolder[];
  onCreateFolder: () => void;
  onOpenDocument: (id: string) => void;
}) {
  return (
    <section className="border-t border-[#252525] pt-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SectionHeading eyebrow="Pastas" title="Documentação de integracoes" />
        <Button onClick={onCreateFolder} size="sm" variant="create">
          <FolderPlus className="size-3.5" />
          Criar pasta
        </Button>
      </div>
      <div className="space-y-3">
        {folders.map((folder, index) => (
          <div className="rounded-md border border-[#252525]" key={folder.id}>
            <div className="flex h-10 items-center gap-2 border-b border-[#252525] px-3">
              <Folder className="size-3.5 text-[#777]" />
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium text-white">{folder.name}</p>
                <p className="truncate text-[11px] text-[#777]">{folder.description}</p>
              </div>
              <span className="ml-auto text-[11px] text-[#666]">{index === 0 ? documents.length : 0} arquivos</span>
            </div>
            <div className="divide-y divide-[#252525]">
              {index !== 0 || documents.length === 0 ? <p className="px-3 py-3 text-[12px] text-[#8A8A8A]">Nenhum arquivo criado ainda.</p> : null}
              {index === 0 ? documents.map((document) => (
                <button className="grid w-full gap-3 px-3 py-3 text-left transition-colors hover:bg-[#111] sm:grid-cols-[78px_1fr]" key={document.id} onClick={() => onOpenDocument(document.id)} type="button">
                  <DocumentPreview />
                  <span className="min-w-0 py-1">
                    <span className="block text-[14px] font-medium text-white">{document.title}</span>
                    <span className="mt-1 block text-[12px] text-[#8A8A8A]">{document.author} - {formatDate(document.updatedAt)}</span>
                    <span className="mt-2 line-clamp-2 block text-[12.5px] leading-5 text-[#B7B7B7]">{document.description}</span>
                  </span>
                </button>
              )) : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function DocumentPreview() {
  return (
    <span className="flex h-24 items-start justify-center rounded-md bg-white p-2 shadow-inner">
      <span className="mt-1 h-full w-full rounded-[2px] border border-[#D8D8D8] bg-[linear-gradient(#F7F7F7,#FFFFFF)] px-1.5 py-2">
        <span className="mb-1 block h-1.5 w-8 rounded-full bg-[#D8D8D8]" />
        <span className="mb-1 block h-1 w-full rounded-full bg-[#E5E5E5]" />
        <span className="mb-1 block h-1 w-10/12 rounded-full bg-[#E5E5E5]" />
        <span className="mb-1 block h-1 w-11/12 rounded-full bg-[#E5E5E5]" />
        <span className="block h-1 w-7/12 rounded-full bg-[#E5E5E5]" />
      </span>
    </span>
  );
}
