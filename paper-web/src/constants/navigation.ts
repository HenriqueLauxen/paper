import {
  AlertTriangle,
  Building2,
  Database,
  FileCode2,
  GitBranch,
  Home,
  Link2,
  Paperclip,
  Users,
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
    ],
  },
  {
    label: "Documentacao",
    items: [
      { label: "Sistemas", icon: Database, view: { type: "category", category: "Sistema" } },
      { label: "APIs", icon: FileCode2, view: { type: "category", category: "API" } },
      { label: "Integracoes", icon: Link2, view: { type: "category", category: "Integracao" } },
      { label: "Setores", icon: Building2, view: { type: "category", category: "Setor" } },
      { label: "Runbooks", icon: AlertTriangle, view: { type: "category", category: "Runbook" } },
    ],
  },
  {
    label: "Operacional",
    items: [
      { label: "Arquivos", icon: Paperclip, view: { type: "operational", page: "files" } },
      { label: "Fluxos", icon: GitBranch, view: { type: "operational", page: "flows" } },
    ],
  },
  {
    label: "Administracao",
    items: [
      { label: "Usuarios", icon: Users, view: { type: "operational", page: "users" } },
    ],
  },
];
