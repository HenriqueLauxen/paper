import type { PaperDocument } from "@/features/documents/types/document.types";
import { formatDate } from "@/lib/utils/format-date";

export function DocumentList({
  documents,
  isLoading,
  onOpenDocument,
}: {
  documents: PaperDocument[];
  isLoading: boolean;
  onOpenDocument: (id: string) => void;
}) {
  if (isLoading) return <p className="mt-4 text-[13px] text-[#8A8A8A]">Carregando documentos...</p>;
  if (documents.length === 0) return <p className="mt-4 text-[13px] text-[#8A8A8A]">Nenhum documento encontrado.</p>;

  return (
    <div className="mt-4 divide-y divide-[#252525]">
      {documents.map((document) => (
        <button
          className="grid w-full gap-3 rounded-md px-2 py-3 text-left transition-colors hover:bg-[#111] md:grid-cols-[1fr_130px_120px]"
          key={document.id}
          onClick={() => onOpenDocument(document.id)}
          type="button"
        >
          <span>
            <span className="block text-[13.5px] font-medium text-white">{document.title}</span>
            <span className="mt-1 block text-[12.5px] leading-5 text-[#8A8A8A]">{document.description}</span>
            <span className="mt-1.5 flex flex-wrap gap-1.5">
              {document.tags.map((tag) => (
                <span className="rounded-md border border-[#252525] px-1.5 py-0.5 text-[11px] text-[#8A8A8A]" key={tag}>
                  {tag}
                </span>
              ))}
            </span>
          </span>
          <span className="text-[12px] text-[#8A8A8A]">{document.author}</span>
          <span className="text-[12px] text-[#8A8A8A]">{formatDate(document.updatedAt)}</span>
        </button>
      ))}
    </div>
  );
}
