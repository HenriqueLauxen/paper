import { Building2, Factory, Headphones, Landmark, Truck, Users } from "lucide-react";

import type {
  ApiCollection,
  IntegrationFolder,
  SectorCard,
  SectorFlow,
  SectorIconOption,
} from "@/features/documents/types/category.types";

export const initialApiCollections: ApiCollection[] = [
  {
    description: "Contratos e endpoints principais da operacão.",
    folders: ["Autenticacão", "Cadastros", "Operacão"],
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

export const initialIntegrationFolders: IntegrationFolder[] = [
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

export const sectorIconOptions: SectorIconOption[] = [
  { icon: Building2, label: "Administrativo", value: "building" },
  { icon: Factory, label: "Operacão", value: "factory" },
  { icon: Headphones, label: "Atendimento", value: "support" },
  { icon: Landmark, label: "Financeiro", value: "finance" },
  { icon: Truck, label: "Logistica", value: "logistics" },
  { icon: Users, label: "Pessoas", value: "people" },
];

export const initialSectors: SectorCard[] = [
  {
    description: "Fluxos e documentos de operacão, atendimento e execucão diaria.",
    icon: "factory",
    id: "operacão",
    name: "Operacão",
  },
  {
    description: "Procedimentos financeiros, conciliacoes e regras de aprovacão.",
    icon: "finance",
    id: "financeiro",
    name: "Financeiro",
  },
  {
    description: "Atendimento, escalonamento e comunicacão com usuarios.",
    icon: "support",
    id: "atendimento",
    name: "Atendimento",
  },
];

export const initialSectorFlows: SectorFlow[] = [
  {
    description: "Fluxo operacional com entradas, validacoes e saidas do processo.",
    id: "processo-operacional",
    name: "Processo operacional",
  },
  {
    description: "Encaminhamento entre areas, revisao e conclusao da demanda.",
    id: "triagem-e-aprovacão",
    name: "Triagem e aprovacão",
  },
];
