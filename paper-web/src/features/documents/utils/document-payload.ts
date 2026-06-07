import type { DocumentCategory, DocumentPayload, PaperDocument } from "@/features/documents/types/document.types";

export const emptyPayload = (category: DocumentCategory): DocumentPayload => ({
  author: "Henrique",
  category,
  content: "Descreva aqui o conhecimento operacional, passos, impactos e pontos de atencão.",
  description: "Nova Documentação operacional.",
  tags: [],
  title: `Novo documento de ${category}`,
});

export function toPayload(document: PaperDocument): DocumentPayload {
  return {
    author: document.author,
    category: document.category,
    content: document.content,
    description: document.description,
    tags: Array.isArray(document.tags) ? document.tags : [],
    title: document.title,
  };
}
