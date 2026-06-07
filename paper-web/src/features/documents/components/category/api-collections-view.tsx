import { Folder, FolderPlus, Layers3 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/features/documents/components/view-primitives";
import type { ApiCollection } from "@/features/documents/types/category.types";
import type { PaperDocument } from "@/features/documents/types/document.types";
import { cn } from "@/lib/utils/cn";

export function ApiCollectionsView({
  activeCollection,
  collections,
  documents,
  onCreateCollection,
  onCreateFolder,
  onOpenDocument,
  onSelectCollection,
}: {
  activeCollection?: ApiCollection;
  collections: ApiCollection[];
  documents: PaperDocument[];
  onCreateCollection: () => void;
  onCreateFolder: () => void;
  onOpenDocument: (id: string) => void;
  onSelectCollection: (id: string) => void;
}) {
  return (
    <section className="border-t border-[#252525] pt-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SectionHeading eyebrow="Collections" title="Collections de APIs" />
        <Button onClick={onCreateCollection} size="sm" variant="create">
          <Layers3 className="size-3.5" />
          Criar coleção
        </Button>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {collections.map((collection) => (
          <button
            className={cn(
              "rounded-md border border-[#252525] px-3 py-3 text-left transition-colors hover:bg-[#111]",
              activeCollection?.id === collection.id && "border-[#3A3A3A] bg-[#111]"
            )}
            key={collection.id}
            onClick={() => onSelectCollection(collection.id)}
            type="button"
          >
            <span className="flex items-center gap-2 text-[13.5px] font-medium text-white">
              <Layers3 className="size-3.5 text-[#777]" />
              {collection.name}
            </span>
            <span className="mt-1 block text-[12px] leading-5 text-[#8A8A8A]">{collection.description}</span>
            <span className="mt-2 block text-[11px] text-[#666]">{collection.folders.length} funcionalidades</span>
          </button>
        ))}
      </div>

      {activeCollection ? (
        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-medium text-white">{activeCollection.name}</h3>
              <p className="mt-1 text-[12px] text-[#8A8A8A]">Pastas por funcionalidade dentro da collection.</p>
            </div>
            <Button onClick={onCreateFolder} size="sm" variant="create">
              <FolderPlus className="size-3.5" />
              Criar pasta
            </Button>
          </div>
          <div className="space-y-2">
            {activeCollection.folders.map((folder, index) => (
              <ApiFolderRow documents={index === 0 ? documents : []} folder={folder} key={`${activeCollection.id}-${folder}`} onOpenDocument={onOpenDocument} />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ApiFolderRow({ documents, folder, onOpenDocument }: { documents: PaperDocument[]; folder: string; onOpenDocument: (id: string) => void }) {
  return (
    <div className="rounded-md border border-[#252525]">
      <div className="flex h-9 items-center gap-2 border-b border-[#252525] px-3 text-[13px] text-white">
        <Folder className="size-3.5 text-[#777]" />
        <span className="font-medium">{folder}</span>
        <span className="ml-auto text-[11px] text-[#666]">{documents.length} APIs</span>
      </div>
      <div className="divide-y divide-[#252525]">
        {documents.length === 0 ? <p className="px-3 py-3 text-[12px] text-[#8A8A8A]">Nenhuma API vinculada ainda.</p> : null}
        {documents.map((document) => (
          <button className="flex w-full items-start gap-3 px-3 py-3 text-left transition-colors hover:bg-[#111]" key={document.id} onClick={() => onOpenDocument(document.id)} type="button">
            <span className="mt-1 size-1.5 shrink-0 rounded-full bg-[#6EA8FF]" />
            <span className="min-w-0">
              <span className="block truncate text-[13.5px] font-medium text-white">{document.title}</span>
              <span className="mt-1 line-clamp-2 block text-[12px] leading-5 text-[#8A8A8A]">{document.description}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
