import {
  AlertTriangle,
  Building2,
  Database,
  FileCode2,
  FileText,
  GitBranch,
  Home,
  Link2,
  Network,
  Paperclip,
  Search,
  Settings,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";

import type { DocumentCategory } from "@/features/documents/types/document.types";
import type { PaperFile } from "@/features/files/types/file.types";

export type SidebarState = "expanded" | "collapsed";
export type OperationalPage = "files" | "flows" | "bpmn" | "incidents" | "search" | "users" | "settings";
export type View =
  | { type: "home" }
  | { type: "category"; category: DocumentCategory }
  | { type: "document"; id: string }
  | { type: "file"; file: PaperFile; documentId: string }
  | { type: "operational"; page: OperationalPage };

export type SidebarItem = {
  icon: LucideIcon;
  label: string;
  view: View;
};

export type SidebarGroup = {
  items: SidebarItem[];
  label: string;
};

export const avatarUrl =
  "https://mir-s3-cdn-cf.behance.net/project_modules/max_1200/599e3b95636919.5eb96c0445ea7.jpg";

export const sidebarGroups: SidebarGroup[] = [
  {
    label: "Principal",
    items: [
      { label: "Home", icon: Home, view: { type: "home" } },
      { label: "Busca", icon: Search, view: { type: "operational", page: "search" } },
    ],
  },
  {
    label: "Documentacao",
    items: [
      { label: "Sistemas", icon: Database, view: { type: "category", category: "Sistema" } },
      { label: "APIs", icon: FileCode2, view: { type: "category", category: "API" } },
      { label: "Integracoes", icon: Link2, view: { type: "category", category: "Integracao" } },
      { label: "Processos", icon: Workflow, view: { type: "category", category: "Processo" } },
      { label: "Setores", icon: Building2, view: { type: "category", category: "Setor" } },
      { label: "Runbooks", icon: AlertTriangle, view: { type: "category", category: "Runbook" } },
      { label: "Acessos", icon: Users, view: { type: "category", category: "Acesso" } },
      { label: "Regras", icon: FileText, view: { type: "category", category: "Regra de Negocio" } },
      { label: "Geral", icon: FileText, view: { type: "category", category: "Geral" } },
    ],
  },
  {
    label: "Operacional",
    items: [
      { label: "Arquivos", icon: Paperclip, view: { type: "operational", page: "files" } },
      { label: "Fluxos", icon: GitBranch, view: { type: "operational", page: "flows" } },
      { label: "BPMN", icon: Network, view: { type: "operational", page: "bpmn" } },
      { label: "Incidentes", icon: AlertTriangle, view: { type: "operational", page: "incidents" } },
    ],
  },
  {
    label: "Administracao",
    items: [
      { label: "Usuarios", icon: Users, view: { type: "operational", page: "users" } },
      { label: "Configuracoes", icon: Settings, view: { type: "operational", page: "settings" } },
    ],
  },
];
