"use client";

import { Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ApiWorkspaceView } from "@/features/documents/components/category/api-workspace-view";
import { SectorsView } from "@/features/documents/components/category/sectors-view";
import { DocumentList } from "@/features/documents/components/document-list";
import type { DocumentCategory, PaperDocument } from "@/features/documents/types/document.types";
import { IntegrationsView } from "@/features/integrations/components/integrations-view";
import { SystemsView } from "@/features/systems/components/systems-view";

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
  const isApiCategory = category === "API";
  const isIntegrationCategory = category === "Integracão";
  const isSectorCategory = category === "Setor";
  const isSystemsCategory = category === "Sistemas";

  if (isSystemsCategory) return <SystemsView onOpenSystem={onOpenSystem} />;
  if (isApiCategory) return <ApiWorkspaceView />;
  if (isIntegrationCategory) return <IntegrationsView />;
  if (isSectorCategory) return <SectorsView />;

  return (
    <>
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-normal">{category}</h1>
        </div>
        <Button onClick={onCreate} size="sm" variant="create">
          <Plus className="size-3.5" />
          Criar documento
        </Button>
      </section>

      <section className="border-t border-[#252525] pt-5">
        <label className="flex h-8 max-w-lg items-center gap-2 rounded-md border border-[#252525] bg-[#101010] px-2.5 text-[13px] text-[#8A8A8A]">
          <Search className="size-3.5" />
          <input
            className="min-w-0 flex-1 bg-transparent text-white outline-none placeholder:text-[#666]"
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Buscar por título, conteúdo ou descrição"
            value={search}
          />
        </label>
        <DocumentList documents={documents} isLoading={isLoading} onOpenDocument={onOpenDocument} />
      </section>
    </>
  );
}
