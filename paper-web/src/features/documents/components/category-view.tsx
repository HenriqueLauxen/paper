"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Building2,
  Calendar,
  Factory,
  Folder,
  FolderPlus,
  GitBranch,
  Headphones,
  Landmark,
  Layers3,
  Network,
  Plus,
  Search,
  StickyNote,
  Truck,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { categoryDescriptions } from "@/constants/categories";
import { DocumentList } from "@/features/documents/components/document-list";
import { EmptyText, SectionHeading } from "@/features/documents/components/view-primitives";
import type { DocumentCategory, PaperDocument } from "@/features/documents/types/document.types";
import { FlowViewer } from "@/features/flows/components/flow-viewer";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format-date";

type ApiCollection = {
  description: string;
  folders: string[];
  id: string;
  name: string;
};

type IntegrationFolder = {
  description: string;
  id: string;
  name: string;
};

type SectorIconName = "building" | "factory" | "support" | "finance" | "logistics" | "people";

type SectorCard = {
  description: string;
  icon: SectorIconName;
  id: string;
  name: string;
};

type SectorFlow = {
  description: string;
  id: string;
  name: string;
};

const initialApiCollections: ApiCollection[] = [
  {
    description: "Contratos e endpoints principais da operacao.",
    folders: ["Autenticacao", "Cadastros", "Operacao"],
    id: "core-apis",
    name: "Core APIs",
  },
  {
    description: "APIs consumidas por sistemas e parceiros externos.",
    folders: ["Webhooks", "Integracoes", "Relatorios"],
    id: "integrations",
    name: "Integracoes",
  },
];

const initialIntegrationFolders: IntegrationFolder[] = [
  {
    description: "Documentos de troca entre sistemas, payloads e pontos de entrada.",
    id: "sistemas",
    name: "Sistemas",
  },
  {
    description: "Arquivos, rotinas e eventos usados nas integracoes operacionais.",
    id: "rotinas",
    name: "Rotinas",
  },
];

const sectorIconOptions: Array<{ icon: LucideIcon; label: string; value: SectorIconName }> = [
  { icon: Building2, label: "Administrativo", value: "building" },
  { icon: Factory, label: "Operacao", value: "factory" },
  { icon: Headphones, label: "Atendimento", value: "support" },
  { icon: Landmark, label: "Financeiro", value: "finance" },
  { icon: Truck, label: "Logistica", value: "logistics" },
  { icon: Users, label: "Pessoas", value: "people" },
];

const initialSectors: SectorCard[] = [
  {
    description: "Fluxos e documentos de operacao, atendimento e execucao diaria.",
    icon: "factory",
    id: "operacao",
    name: "Operacao",
  },
  {
    description: "Procedimentos financeiros, conciliacoes e regras de aprovacao.",
    icon: "finance",
    id: "financeiro",
    name: "Financeiro",
  },
  {
    description: "Atendimento, escalonamento e comunicacao com usuarios.",
    icon: "support",
    id: "atendimento",
    name: "Atendimento",
  },
];

const initialSectorFlows: SectorFlow[] = [
  {
    description: "Fluxo operacional com entradas, validacoes e saidas do processo.",
    id: "processo-operacional",
    name: "Processo operacional",
  },
  {
    description: "Encaminhamento entre areas, revisao e conclusao da demanda.",
    id: "triagem-e-aprovacao",
    name: "Triagem e aprovacao",
  },
];
export function CategoryView({
  category,
  documents,
  isLoading,
  onCreate,
  onOpenDocument,
  onSearch,
  search,
}: {
  category: DocumentCategory;
  documents: PaperDocument[];
  isLoading: boolean;
  onCreate: () => void;
  onOpenDocument: (id: string) => void;
  onSearch: (value: string) => void;
  search: string;
}) {
  const [apiCollections, setApiCollections] = useState<ApiCollection[]>(initialApiCollections);
  const [activeApiCollectionId, setActiveApiCollectionId] = useState(initialApiCollections[0]?.id ?? "");
  const [integrationFolders, setIntegrationFolders] = useState<IntegrationFolder[]>(initialIntegrationFolders);
  const [sectors, setSectors] = useState<SectorCard[]>(initialSectors);
  const [activeSectorId, setActiveSectorId] = useState(initialSectors[0]?.id ?? "");
  const [activeSectorFlow, setActiveSectorFlow] = useState<SectorFlow | null>(null);
  const isApiCategory = category === "API";
  const isIntegrationCategory = category === "Integracao";
  const isSectorCategory = category === "Setor";
  const activeApiCollection = apiCollections.find((collection) => collection.id === activeApiCollectionId);
  const activeSector = sectors.find((sector) => sector.id === activeSectorId);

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

  function handleCreateIntegrationFolder() {
    const name = window.prompt("Nome da pasta");

    if (!name?.trim()) return;

    setIntegrationFolders((current) => [
      ...current,
      {
        description: "Pasta customizada de documentos de integracao.",
        id: `${Date.now()}-${name.toLowerCase().replace(/\s+/g, "-")}`,
        name: name.trim(),
      },
    ]);
  }

  function handleCreateSector() {
    const name = window.prompt("Nome do setor");

    if (!name?.trim()) return;

    const iconOptions = sectorIconOptions.map((option, index) => `${index + 1}. ${option.label}`).join("\n");
    const selectedIcon = Number(window.prompt(`Icone do setor:\n${iconOptions}`)) - 1;
    const icon = sectorIconOptions[selectedIcon]?.value ?? "building";
    const sector: SectorCard = {
      description: "Setor customizado com fluxos e documentos operacionais.",
      icon,
      id: `${Date.now()}-${name.toLowerCase().replace(/\s+/g, "-")}`,
      name: name.trim(),
    };

    setSectors((current) => [...current, sector]);
    setActiveSectorId(sector.id);
    setActiveSectorFlow(null);
  }

  return (
    <>
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] text-[#666]">Documentacao</p>
          <h1 className="mt-2 text-[26px] font-semibold leading-tight tracking-normal">{category}</h1>
          <p className="mt-2 max-w-xl text-[13px] leading-6 text-[#B7B7B7]">{categoryDescriptions[category]}</p>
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

      {isIntegrationCategory ? (
        <IntegrationFoldersView
          documents={documents}
          folders={integrationFolders}
          onCreateFolder={handleCreateIntegrationFolder}
          onOpenDocument={onOpenDocument}
        />
      ) : null}

      {isSectorCategory ? (
        <SectorsView
          activeFlow={activeSectorFlow}
          activeSector={activeSector}
          documents={documents}
          onBackFromFlow={() => setActiveSectorFlow(null)}
          onCreateSector={handleCreateSector}
          onOpenDocument={onOpenDocument}
          onOpenFlow={setActiveSectorFlow}
          onSelectSector={(sectorId) => {
            setActiveSectorId(sectorId);
            setActiveSectorFlow(null);
          }}
          sectors={sectors}
        />
      ) : null}

      {!isApiCategory && !isIntegrationCategory && !isSectorCategory ? (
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

function IntegrationFoldersView({
  documents,
  folders,
  onCreateFolder,
  onOpenDocument,
}: {
  documents: PaperDocument[];
  folders: IntegrationFolder[];
  onCreateFolder: () => void;
  onOpenDocument: (id: string) => void;
}) {
  return (
    <section className="border-t border-[#252525] pt-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SectionHeading eyebrow="Pastas" title="Documentacao de integracoes" />
        <Button
          className="h-7 border-[#252525] text-[#8A8A8A] hover:bg-[#1C1C1C] hover:text-white"
          onClick={onCreateFolder}
          variant="outline"
        >
          <FolderPlus className="size-3.5" />
          Nova pasta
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
              {index !== 0 || documents.length === 0 ? (
                <p className="px-3 py-3 text-[12px] text-[#8A8A8A]">Nenhum arquivo criado ainda.</p>
              ) : null}
              {index === 0
                ? documents.map((document) => (
                    <button
                      className="grid w-full gap-3 px-3 py-3 text-left transition-colors hover:bg-[#111] sm:grid-cols-[78px_1fr]"
                      key={document.id}
                      onClick={() => onOpenDocument(document.id)}
                      type="button"
                    >
                      <span className="flex h-24 items-start justify-center rounded-md bg-white p-2 shadow-inner">
                        <span className="mt-1 h-full w-full rounded-[2px] border border-[#D8D8D8] bg-[linear-gradient(#F7F7F7,#FFFFFF)] px-1.5 py-2">
                          <span className="mb-1 block h-1.5 w-8 rounded-full bg-[#D8D8D8]" />
                          <span className="mb-1 block h-1 w-full rounded-full bg-[#E5E5E5]" />
                          <span className="mb-1 block h-1 w-10/12 rounded-full bg-[#E5E5E5]" />
                          <span className="mb-1 block h-1 w-11/12 rounded-full bg-[#E5E5E5]" />
                          <span className="block h-1 w-7/12 rounded-full bg-[#E5E5E5]" />
                        </span>
                      </span>
                      <span className="min-w-0 py-1">
                        <span className="block text-[14px] font-medium text-white">{document.title}</span>
                        <span className="mt-1 block text-[12px] text-[#8A8A8A]">
                          {document.author} - {formatDate(document.updatedAt)}
                        </span>
                        <span className="mt-2 line-clamp-2 block text-[12.5px] leading-5 text-[#B7B7B7]">
                          {document.description}
                        </span>
                      </span>
                    </button>
                  ))
                : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SectorsView({
  activeFlow,
  activeSector,
  documents,
  onBackFromFlow,
  onCreateSector,
  onOpenDocument,
  onOpenFlow,
  onSelectSector,
  sectors,
}: {
  activeFlow: SectorFlow | null;
  activeSector?: SectorCard;
  documents: PaperDocument[];
  onBackFromFlow: () => void;
  onCreateSector: () => void;
  onOpenDocument: (id: string) => void;
  onOpenFlow: (flow: SectorFlow) => void;
  onSelectSector: (sectorId: string) => void;
  sectors: SectorCard[];
}) {
  if (activeFlow) {
    return <SectorFlowDetail flow={activeFlow} onBack={onBackFromFlow} sector={activeSector} />;
  }

  return (
    <section className="border-t border-[#252525] pt-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SectionHeading eyebrow="Setores" title="Areas da operacao" />
        <Button
          className="h-7 border-[#252525] text-[#8A8A8A] hover:bg-[#1C1C1C] hover:text-white"
          onClick={onCreateSector}
          variant="outline"
        >
          <Plus className="size-3.5" />
          Novo setor
        </Button>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {sectors.map((sector) => (
          <SectorCardButton
            isActive={activeSector?.id === sector.id}
            key={sector.id}
            onClick={() => onSelectSector(sector.id)}
            sector={sector}
          />
        ))}
      </div>

      {activeSector ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <section>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <SectionHeading eyebrow={activeSector.name} title="Fluxos" />
              <span className="text-[11px] text-[#666]">{initialSectorFlows.length} fluxos</span>
            </div>
            <div className="space-y-2">
              {initialSectorFlows.map((flow) => (
                <button
                  className="flex w-full items-start gap-3 rounded-md border border-[#252525] px-3 py-3 text-left transition-colors hover:bg-[#111]"
                  key={flow.id}
                  onClick={() => onOpenFlow(flow)}
                  type="button"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-md bg-[#1C1C1C] text-[#8A8A8A]">
                    <GitBranch className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-medium text-white">{flow.name}</span>
                    <span className="mt-1 line-clamp-2 block text-[12px] leading-5 text-[#8A8A8A]">
                      {flow.description}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <SectionHeading eyebrow={activeSector.name} title="Documentos" />
              <span className="text-[11px] text-[#666]">{documents.length} documentos</span>
            </div>
            <SectorDocumentsList documents={documents} onOpenDocument={onOpenDocument} />
          </section>
        </div>
      ) : null}
    </section>
  );
}

function SectorCardButton({
  isActive,
  onClick,
  sector,
}: {
  isActive: boolean;
  onClick: () => void;
  sector: SectorCard;
}) {
  const Icon = sectorIconOptions.find((option) => option.value === sector.icon)?.icon ?? Building2;

  return (
    <button
      className={cn(
        "rounded-md border border-[#252525] px-3 py-3 text-left transition-colors hover:bg-[#111]",
        isActive && "border-[#3A3A3A] bg-[#111]"
      )}
      onClick={onClick}
      type="button"
    >
      <span className="mb-3 grid size-8 place-items-center rounded-md bg-[#1C1C1C] text-[#8A8A8A]">
        <Icon className="size-4" />
      </span>
      <span className="block text-[13.5px] font-medium text-white">{sector.name}</span>
      <span className="mt-1 line-clamp-2 block text-[12px] leading-5 text-[#8A8A8A]">{sector.description}</span>
    </button>
  );
}

function SectorDocumentsList({
  documents,
  onOpenDocument,
}: {
  documents: PaperDocument[];
  onOpenDocument: (id: string) => void;
}) {
  if (documents.length === 0) {
    return <p className="rounded-md border border-[#252525] px-3 py-3 text-[12px] text-[#8A8A8A]">Nenhum documento criado ainda.</p>;
  }

  return (
    <div className="divide-y divide-[#252525] rounded-md border border-[#252525]">
      {documents.map((document) => (
        <button
          className="grid w-full gap-3 px-3 py-3 text-left transition-colors hover:bg-[#111] sm:grid-cols-[72px_1fr]"
          key={document.id}
          onClick={() => onOpenDocument(document.id)}
          type="button"
        >
          <DocumentPreviewThumb />
          <span className="min-w-0 py-1">
            <span className="block text-[13.5px] font-medium text-white">{document.title}</span>
            <span className="mt-1 block text-[12px] text-[#8A8A8A]">
              {document.author} - {formatDate(document.updatedAt)}
            </span>
            <span className="mt-2 line-clamp-2 block text-[12.5px] leading-5 text-[#B7B7B7]">
              {document.description}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

function DocumentPreviewThumb() {
  return (
    <span className="flex h-20 items-start justify-center rounded-md bg-white p-2 shadow-inner">
      <span className="h-full w-full rounded-[2px] border border-[#D8D8D8] bg-[linear-gradient(#F7F7F7,#FFFFFF)] px-1.5 py-2">
        <span className="mb-1 block h-1.5 w-8 rounded-full bg-[#D8D8D8]" />
        <span className="mb-1 block h-1 w-full rounded-full bg-[#E5E5E5]" />
        <span className="mb-1 block h-1 w-10/12 rounded-full bg-[#E5E5E5]" />
        <span className="mb-1 block h-1 w-11/12 rounded-full bg-[#E5E5E5]" />
        <span className="block h-1 w-7/12 rounded-full bg-[#E5E5E5]" />
      </span>
    </span>
  );
}

function SectorFlowDetail({
  flow,
  onBack,
  sector,
}: {
  flow: SectorFlow;
  onBack: () => void;
  sector?: SectorCard;
}) {
  return (
    <section className="border-t border-[#252525] pt-5">
      <button
        className="mb-4 inline-flex h-7 items-center gap-2 rounded-md px-2 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white"
        onClick={onBack}
        type="button"
      >
        <ArrowLeft className="size-3.5" />
        Voltar
      </button>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] text-[#666]">{sector?.name ?? "Setor"} / Fluxo</p>
          <h2 className="mt-2 text-[24px] font-semibold leading-tight text-white">{flow.name}</h2>
          <p className="mt-2 max-w-xl text-[13px] leading-6 text-[#8A8A8A]">{flow.description}</p>
        </div>
        <span className="inline-flex h-7 items-center gap-2 rounded-md border border-[#252525] px-2.5 text-[12px] text-[#8A8A8A]">
          <Network className="size-3.5" />
          Visualizacao
        </span>
      </div>
      <div className="rounded-md border border-[#252525] bg-[#101010]">
        <div className="flex h-9 items-center gap-2 border-b border-[#252525] px-3 text-[12px] text-[#8A8A8A]">
          <span className="size-2 rounded-full bg-[#F87171]" />
          <span className="size-2 rounded-full bg-[#FBBF24]" />
          <span className="size-2 rounded-full bg-[#34D399]" />
          <span className="ml-2">Fluxo operacional</span>
        </div>
        <FlowViewer />
      </div>
    </section>
  );
}

function ApiCollectionsView({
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
        <Button
          className="h-7 border-[#252525] text-[#8A8A8A] hover:bg-[#1C1C1C] hover:text-white"
          onClick={onCreateCollection}
          variant="outline"
        >
          <Layers3 className="size-3.5" />
          Nova collection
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
            <Button
              className="h-7 border-[#252525] text-[#8A8A8A] hover:bg-[#1C1C1C] hover:text-white"
              onClick={onCreateFolder}
              variant="outline"
            >
              <FolderPlus className="size-3.5" />
              Nova pasta
            </Button>
          </div>

          <div className="space-y-2">
            {activeCollection.folders.map((folder, index) => (
              <ApiFolderRow
                documents={index === 0 ? documents : []}
                folder={folder}
                key={`${activeCollection.id}-${folder}`}
                onOpenDocument={onOpenDocument}
              />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ApiFolderRow({
  documents,
  folder,
  onOpenDocument,
}: {
  documents: PaperDocument[];
  folder: string;
  onOpenDocument: (id: string) => void;
}) {
  return (
    <div className="rounded-md border border-[#252525]">
      <div className="flex h-9 items-center gap-2 border-b border-[#252525] px-3 text-[13px] text-white">
        <Folder className="size-3.5 text-[#777]" />
        <span className="font-medium">{folder}</span>
        <span className="ml-auto text-[11px] text-[#666]">{documents.length} APIs</span>
      </div>

      <div className="divide-y divide-[#252525]">
        {documents.length === 0 ? (
          <p className="px-3 py-3 text-[12px] text-[#8A8A8A]">Nenhuma API vinculada ainda.</p>
        ) : null}
        {documents.map((document) => (
          <button
            className="flex w-full items-start gap-3 px-3 py-3 text-left transition-colors hover:bg-[#111]"
            key={document.id}
            onClick={() => onOpenDocument(document.id)}
            type="button"
          >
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

export function IntegrationDocumentView({
  document,
  isLoading,
}: {
  document: PaperDocument | null;
  isLoading: boolean;
}) {
  const [viewMode, setViewMode] = useState<"overview" | "pdf">("overview");

  if (isLoading || !document) return <EmptyText>Carregando integracao...</EmptyText>;

  const year = new Date(document.createdAt).getFullYear();

  return (
    <section className="grid gap-8 lg:grid-cols-[180px_1fr]">
      <aside className="space-y-5 border-b border-[#252525] pb-5 lg:border-b-0 lg:pb-0">
        <div>
          <p className="mb-1 flex items-center gap-2 text-[11px] text-[#666]">
            <Calendar className="size-3.5" />
            Ano
          </p>
          <p className="text-[13px] text-white">{Number.isNaN(year) ? "Nao informado" : year}</p>
        </div>
        <div>
          <p className="mb-1 flex items-center gap-2 text-[11px] text-[#666]">
            <User className="size-3.5" />
            Autor
          </p>
          <p className="text-[13px] text-white">{document.author}</p>
        </div>
        <div>
          <p className="mb-1 flex items-center gap-2 text-[11px] text-[#666]">
            <StickyNote className="size-3.5" />
            Anotacoes
          </p>
          <p className="text-[12px] leading-5 text-[#8A8A8A]">
            Use este espaco para observacoes operacionais, impactos e dependencias da integracao.
          </p>
        </div>
      </aside>

      <article className="min-w-0">
        <h1 className="text-[30px] font-semibold leading-tight tracking-normal text-white">{document.title}</h1>
        <p className="mt-3 max-w-2xl text-[14px] leading-6 text-[#B7B7B7]">{document.description}</p>

        <div className="mt-5 border-b border-[#252525]">
          <div className="flex gap-2">
            {(["overview", "pdf"] as const).map((item) => (
              <button
                className={cn(
                  "h-8 px-3 text-[13px] font-medium text-[#8A8A8A] transition-colors hover:text-white",
                  viewMode === item && "border-b border-white text-white"
                )}
                key={item}
                onClick={() => setViewMode(item)}
                type="button"
              >
                {item === "overview" ? "Overview" : "PDF"}
              </button>
            ))}
          </div>
        </div>

        {viewMode === "overview" ? (
          <div className="mt-5 max-w-3xl whitespace-pre-wrap text-[14px] leading-7 text-[#E5E5E5]">
            {document.content}
          </div>
        ) : (
          <div className="mt-5 rounded-md border border-[#252525] bg-white p-4 text-[#1A1A1A]">
            <div className="mx-auto min-h-[520px] max-w-[520px] rounded-sm border border-[#D8D8D8] bg-white px-8 py-10 shadow-sm">
              <div className="mb-8 flex items-center justify-between text-[10px] text-[#666]">
                <span>Paper</span>
                <span>{formatDate(document.updatedAt)}</span>
              </div>
              <h2 className="text-center text-[18px] font-semibold leading-snug">{document.title}</h2>
              <p className="mt-4 text-center text-[11px] text-[#666]">{document.author}</p>
              <div className="mt-8 space-y-2">
                <span className="block h-2 w-full rounded-full bg-[#E5E5E5]" />
                <span className="block h-2 w-11/12 rounded-full bg-[#E5E5E5]" />
                <span className="block h-2 w-10/12 rounded-full bg-[#E5E5E5]" />
                <span className="block h-2 w-full rounded-full bg-[#E5E5E5]" />
                <span className="block h-2 w-8/12 rounded-full bg-[#E5E5E5]" />
              </div>
              <p className="mt-8 text-[12px] leading-6 text-[#333]">{document.description}</p>
            </div>
          </div>
        )}
      </article>
    </section>
  );
}



