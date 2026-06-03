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
  if (isLoading) return <p className="mt-5 text-sm text-[#8A8A8A]">Carregando documentos...</p>;
  if (documents.length === 0) return <p className="mt-5 text-sm text-[#8A8A8A]">Nenhum documento encontrado.</p>;

  return (
    <div className="mt-5 divide-y divide-[#252525]">
      {documents.map((document) => (
        <button
          className="grid w-full gap-3 py-4 text-left transition-colors hover:bg-[#111] md:grid-cols-[1fr_150px_130px]"
          key={document.id}
          onClick={() => onOpenDocument(document.id)}
          type="button"
        >
          <span>
            <span className="block text-sm text-white">{document.title}</span>
            <span className="mt-1 block text-sm text-[#8A8A8A]">{document.description}</span>
            <span className="mt-2 flex flex-wrap gap-2">
              {document.tags.map((tag) => (
                <span className="rounded-[4px] border border-[#252525] px-2 py-1 text-[11px] text-[#8A8A8A]" key={tag}>
                  {tag}
                </span>
              ))}
            </span>
          </span>
          <span className="text-xs text-[#8A8A8A]">{document.author}</span>
          <span className="text-xs text-[#8A8A8A]">{formatDate(document.updatedAt)}</span>
        </button>
      ))}
    </div>
  );
}
