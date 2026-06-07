import type { PaperIntegration, IntegrationItem } from "@/features/integrations/types";

async function integrationRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/integrations${path}`, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { message?: string } | null;
    throw new Error(payload?.message || "Erro ao chamar API de integrações.");
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function listIntegrations() {
  return integrationRequest<PaperIntegration[]>("");
}

export function createIntegration(payload: { icon: string; name: string }) {
  return integrationRequest<PaperIntegration>("", {
    body: JSON.stringify(payload),
    method: "POST",
  });
}

export function createIntegrationFolder(integrationId: string, payload: { name: string }) {
  return integrationRequest<{ id: string; items: []; name: string }>(`/${encodeURIComponent(integrationId)}/folders`, {
    body: JSON.stringify(payload),
    method: "POST",
  });
}

export function createIntegrationText(integrationId: string, payload: { content: string; folderId: string; name: string }) {
  return integrationRequest<IntegrationItem>(`/${encodeURIComponent(integrationId)}/items/text`, {
    body: JSON.stringify(payload),
    method: "POST",
  });
}

export function createIntegrationWorkflow(integrationId: string, payload: { description: string; folderId: string; name: string }) {
  return integrationRequest<IntegrationItem>(`/${encodeURIComponent(integrationId)}/items/workflow`, {
    body: JSON.stringify(payload),
    method: "POST",
  });
}

export function uploadIntegrationFile(integrationId: string, folderId: string, file: File) {
  const formData = new FormData();
  formData.append("folderId", folderId);
  formData.append("file", file);

  return integrationRequest<IntegrationItem>(`/${encodeURIComponent(integrationId)}/items/upload`, {
    body: formData,
    method: "POST",
  });
}
