import {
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
  | { type: "system"; slug: string }
  | { type: "document"; id: string }
  | { type: "file"; fileId: PaperFile["id"]; documentId: string }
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
    label: "Documentação",
    items: [
      { label: "Sistemas", icon: Database, view: { type: "category", category: "Sistemas" } },
      { label: "APIs", icon: FileCode2, view: { type: "category", category: "API" } },
      { label: "Integracoes", icon: Link2, view: { type: "category", category: "Integracão" } },
      { label: "Setores", icon: Building2, view: { type: "category", category: "Setor" } },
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
    label: "Administracão",
    items: [
      { label: "Usuarios", icon: Users, view: { type: "operational", page: "users" } },
    ],
  },
];

const categoryRoutes: Record<DocumentCategory, string> = {
  Sistemas: "/documentation/systems",
  API: "/documentation/apis",
  "Integracão": "/documentation/integrations",
  Processo: "/documentation/processes",
  Setor: "/documentation/sectors",
  Acesso: "/documentation/access",
  "Regra de Negocio": "/documentation/business-rules",
  Geral: "/documentation/general",
};

const operationalRoutes: Record<OperationalPage, string> = {
  files: "/files",
  flows: "/flows",
  bpmn: "/bpmn",
  incidents: "/incidents",
  search: "/search",
  users: "/security-view",
  settings: "/settings",
};

export function viewToPath(view: View) {
  if (view.type === "home") return "/";
  if (view.type === "category") return categoryRoutes[view.category];
  if (view.type === "system") return `/sistema/${encodeURIComponent(view.slug)}`;
  if (view.type === "document") return `/documents/${encodeURIComponent(view.id)}`;
  if (view.type === "file") {
    return `/documents/${encodeURIComponent(view.documentId)}/files/${encodeURIComponent(view.fileId)}`;
  }

  return operationalRoutes[view.page];
}

export function pathToView(pathname: string): View {
  const category = getEntryByValue(categoryRoutes, pathname);
  if (category) return { type: "category", category };

  const operationalPage = getEntryByValue(operationalRoutes, pathname);
  if (operationalPage) return { type: "operational", page: operationalPage };

  const segments = pathname.split("/").filter(Boolean).map(decodeURIComponent);
  if (segments[0] === "sistema" && segments[1] && segments.length === 2) {
    return { type: "system", slug: segments[1] };
  }
  if (segments[0] === "documents" && segments[1] && segments[2] === "files" && segments[3]) {
    return { type: "file", documentId: segments[1], fileId: segments[3] };
  }
  if (segments[0] === "documents" && segments[1] && segments.length === 2) {
    return { type: "document", id: segments[1] };
  }

  return { type: "home" };
}

function getEntryByValue<T extends string>(record: Record<T, string>, value: string) {
  return (Object.entries(record) as [T, string][]).find(([, route]) => route === value)?.[0];
}
