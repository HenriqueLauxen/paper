import type { DocumentCategory } from "@/features/documents/types/document.types";

export const categories: DocumentCategory[] = [
  "Sistema",
  "API",
  "Integracao",
  "Processo",
  "Setor",
  "Runbook",
  "Acesso",
  "Regra de Negocio",
  "Geral",
];

export const categoryDescriptions: Record<DocumentCategory, string> = {
  Sistema: "Sistemas internos, aplicacoes e responsabilidades operacionais.",
  API: "Contratos, endpoints, payloads, integracoes e regras de consumo.",
  Integracao: "Trocas entre sistemas, filas, arquivos e pontos de falha.",
  Processo: "Rotinas de negocio, passos operacionais e fluxos de trabalho.",
  Setor: "Conhecimento por area, responsaveis e interfaces internas.",
  Runbook: "Guias objetivos para diagnosticar e resolver incidentes.",
  Acesso: "Aplicacoes, perfis, solicitacoes e procedimentos de acesso.",
  "Regra de Negocio": "Regras criticas que orientam operacoes e sistemas.",
  Geral: "Documentacao geral que nao pertence a uma categoria especifica.",
};
