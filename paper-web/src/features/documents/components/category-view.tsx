"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ApiCollectionsView } from "@/features/documents/components/category/api-collections-view";
import { SectorsView } from "@/features/documents/components/category/sectors-view";
import { DocumentList } from "@/features/documents/components/document-list";
import { initialApiCollections } from "@/features/documents/data/category-data";
import type { ApiCollection } from "@/features/documents/types/category.types";
import type { DocumentCategory, PaperDocument } from "@/features/documents/types/document.types";
import { IntegrationsView } from "@/features/integrations/components/integration";
import { SystemsView } from "@/features/systems/components/systems";

export function CategoryView({
  category,
  documents,
  isLoading,
  onCreate,
  onOpenDocument,
  onOpenSystem,
  onSearch,
  search,
}: {
  category: DocumentCategory;
  documents: PaperDocument[];
  isLoading: boolean;
  onCreate: () => void;
  onOpenDocument: (id: string) => void;
  onOpenSystem: (slug: string) => void;
  onSearch: (value: string) => void;
  search: string;
}) {
  const [apiCollections, setApiCollections] = useState<ApiCollection[]>(initialApiCollections);
  const [activeApiCollectionId, setActiveApiCollectionId] = useState(initialApiCollections[0]?.id ?? "");
  const isApiCategory = category === "API";
  const isIntegrationCategory = category === "Integracão";
  const isSectorCategory = category === "Setor";
  const isSystemsCategory = category === "Sistemas";
  const activeApiCollection = apiCollections.find((collection) => collection.id === activeApiCollectionId);

  function handleCreateApiCollection() {
    const name = window.prompt("Nome da collection");
    if (!name?.trim()) return;

    const collection: ApiCollection = {
      description: "Nova collection de APIs.",
      folders: ["Geral"],
      id: `${Date.now()}-${name.toLowerCase().replace(/\s+/g, "-")}`,
      name: name.trim(),
    };

    setApiCollections((current) => [...current, collection]);
    setActiveApiCollectionId(collection.id);
  }

  function handleCreateApiFolder() {
    if (!activeApiCollection) return;
    const name = window.prompt("Nome da funcionalidade");
    if (!name?.trim()) return;

    setApiCollections((current) =>
      current.map((collection) =>
        collection.id === activeApiCollection.id
          ? { ...collection, folders: [...collection.folders, name.trim()] }
          : collection
      )
    );
  }

  if (isIntegrationCategory) return <IntegrationsView />;
  if (isSectorCategory) return <SectorsView />;
  if (isSystemsCategory) return <SystemsView onOpenSystem={onOpenSystem} />;

  return (
    <>
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-normal">{category}</h1>
        </div>
        <Button className="h-7 bg-[#6EA8FF] text-[#06111F] hover:bg-[#8CBCFF]" onClick={onCreate}>
          <Plus className="size-3.5" />
          {isApiCategory ? "Nova API" : "Novo documento"}
        </Button>
      </section>

      {isApiCategory ? (
        <ApiCollectionsView
          activeCollection={activeApiCollection}
          collections={apiCollections}
          documents={documents}
          onCreateCollection={handleCreateApiCollection}
          onCreateFolder={handleCreateApiFolder}
          onOpenDocument={onOpenDocument}
          onSelectCollection={setActiveApiCollectionId}
        />
      ) : null}

      {!isApiCategory ? (
        <section className="border-t border-[#252525] pt-5">
          <label className="flex h-8 max-w-lg items-center gap-2 rounded-md border border-[#252525] bg-[#101010] px-2.5 text-[13px] text-[#8A8A8A]">
            <Search className="size-3.5" />
            <input
              className="min-w-0 flex-1 bg-transparent text-white outline-none placeholder:text-[#666]"
              onChange={(event) => onSearch(event.target.value)}
              placeholder="Buscar por titulo, conteudo ou descricao"
              value={search}
            />
          </label>
          <DocumentList documents={documents} isLoading={isLoading} onOpenDocument={onOpenDocument} />
        </section>
      ) : null}
    </>
  );
}
