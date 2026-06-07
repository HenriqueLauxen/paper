import type { ApiWorkspace, ApiWorkspaceAction } from "@/features/apis/types";

async function parseResponse(response: Response) {
  const payload = await response.json().catch(() => null) as { message?: string } | null;
  if (!response.ok) throw new Error(payload?.message || "Nao foi possivel salvar as APIs.");
  return payload;
}

export async function getApiWorkspace() {
  const response = await fetch("/api/api-workspaces", { credentials: "include" });
  return parseResponse(response) as Promise<ApiWorkspace>;
}

export async function runApiWorkspaceAction(action: ApiWorkspaceAction) {
  const response = await fetch("/api/api-workspaces", {
    body: JSON.stringify(action),
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });

  return parseResponse(response) as Promise<ApiWorkspace>;
}
