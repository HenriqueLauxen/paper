import { API_URL, apiRequest } from "@/lib/api/client";
import type { PaperFile } from "@/features/files/types/file.types";

export function listDocumentFiles(documentId: string) {
  return apiRequest<PaperFile[]>(`/documents/${documentId}/files`);
}

export function uploadDocumentFile(documentId: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest<PaperFile>(`/documents/${documentId}/files`, {
    body: formData,
    method: "POST",
  });
}

export function deleteStoredFile(id: string) {
  return apiRequest<void>(`/files/${id}`, { method: "DELETE" });
}

export function fileUrl(id: string) {
  return `${API_URL}/files/${id}`;
}

export function fileTextUrl(id: string) {
  return `${API_URL}/files/${id}/text`;
}
