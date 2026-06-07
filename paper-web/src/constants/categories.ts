import type { DocumentCategory } from "@/features/documents/types/document.types";

export const categories: DocumentCategory[] = [
  "Sistemas",
  "API",
  "Integracão",
  "Processo",
  "Setor",
  "Acesso",
  "Regra de Negocio",
  "Geral",
];

export const categoryDescriptions: Record<DocumentCategory, string> = {
  Sistemas: "Sistemas internos, aplicacoes e responsabilidades operacionais.",
  API: "Contratos, endpoints, payloads, integracoes e regras de consumo.",
  Integracão: "Trocas entre sistemas, filas, arquivos e pontos de falha.",
  Processo: "Rotinas de negocio, passos operacionais e fluxos de trabalho.",
  Setor: "Conhecimento por area, responsaveis e interfaces internas.",
  Acesso: "Aplicacoes, perfis, solicitacoes e procedimentos de acesso.",
  "Regra de Negocio": "Regras criticas que orientam operacoes e sistemas.",
  Geral: "Documentação geral que nao pertence a uma categoria especifica.",
};
