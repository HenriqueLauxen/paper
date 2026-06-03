import { apiRequest } from "@/lib/api/client";
import type {
  DocumentCategory,
  DocumentPayload,
  PaperDocument,
} from "@/features/documents/types/document.types";

export function listDocuments(params?: { category?: DocumentCategory; search?: string }) {
  const search = new URLSearchParams();

  if (params?.category) search.set("category", params.category);
  if (params?.search) search.set("search", params.search);

  const query = search.toString();
  return apiRequest<PaperDocument[]>(`/documents${query ? `?${query}` : ""}`);
}

export function getDocument(id: string) {
  return apiRequest<PaperDocument>(`/documents/${id}`);
}

export function createDocument(payload: DocumentPayload) {
  return apiRequest<PaperDocument>("/documents", {
    body: JSON.stringify(payload),
    method: "POST",
  });
}

export function updateDocument(id: string, payload: DocumentPayload) {
  return apiRequest<PaperDocument>(`/documents/${id}`, {
    body: JSON.stringify(payload),
    method: "PUT",
  });
}

export function deleteDocument(id: string) {
  return apiRequest<void>(`/documents/${id}`, { method: "DELETE" });
}
