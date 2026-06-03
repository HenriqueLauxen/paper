import type { PaperFile } from "@/features/files/types/file.types";

export type DocumentCategory =
  | "Sistema"
  | "API"
  | "Integracao"
  | "Processo"
  | "Setor"
  | "Runbook"
  | "Regra de Negocio"
  | "Acesso"
  | "Geral";

export type PaperDocument = {
  id: string;
  title: string;
  description: string;
  content: string;
  category: DocumentCategory;
  tags: string[];
  author: string;
  createdAt: string;
  updatedAt: string;
  files?: PaperFile[];
};

export type DocumentPayload = {
  title: string;
  description: string;
  content: string;
  category: DocumentCategory;
  tags: string[];
  author: string;
};
