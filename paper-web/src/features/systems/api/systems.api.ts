import type { PaperSystem, SystemFile } from "@/features/systems/types";

async function systemsRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/systems${path}`, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(payload?.message || "Erro ao chamar API de sistemas.");
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function listSystems() {
  return systemsRequest<PaperSystem[]>("");
}

export function createSystem(input: { icon: string; logoUrl: string; name: string }) {
  return systemsRequest<PaperSystem>("", {
    body: JSON.stringify(input),
    method: "POST",
  });
}

export function createSystemFolder(slug: string, input: { name: string }) {
  return systemsRequest<PaperSystem>(`/${encodeURIComponent(slug)}/folders`, {
    body: JSON.stringify(input),
    method: "POST",
  });
}

export function uploadSystemFiles(slug: string, folderId: string | null, files: File[]) {
  const formData = new FormData();
  if (folderId) formData.append("folderId", folderId);
  files.forEach((file) => formData.append("files", file));

  return systemsRequest<PaperSystem>(`/${encodeURIComponent(slug)}/files`, {
    body: formData,
    method: "POST",
  });
}

export function createSystemFile(slug: string, input: { content: string; folderId: string; name: string; type: "text" | "docx" | "pdf" }) {
  return systemsRequest<PaperSystem>(`/${encodeURIComponent(slug)}/files`, {
    body: JSON.stringify(input),
    method: "POST",
  });
}

export function systemFilePreviewUrl(file: SystemFile) {
  return `/api/systems/files/${encodeURIComponent(file.id)}`;
}
