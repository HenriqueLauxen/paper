import type { Workflow, WorkflowFile, WorkflowSnapshot, WorkflowStatus } from "@/features/workflows/types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const TOKEN_STORAGE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ACCESS_TOKEN_STORAGE_KEY;
const WORKFLOW_BUCKET = "workflow-files";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const maxFileSize = 50 * 1024 * 1024;
const allowedMimeTypes = new Set([
  "application/json",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/csv",
  "text/plain",
]);

type WorkflowRow = {
  created_at: string;
  description: string;
  id: string;
  snapshot: WorkflowSnapshot;
  status: WorkflowStatus;
  tags: string[];
  title: string;
  updated_at: string;
};

type WorkflowFileRow = {
  created_at: string;
  id: string;
  mime_type: string;
  original_name: string;
  size_bytes: number;
  storage_path: string;
  workflow_id: string;
};

type WorkflowPayload = Partial<{
  description: string;
  snapshot: WorkflowSnapshot;
  status: WorkflowStatus;
  tags: string[];
  title: string;
}>;

export async function listWorkflows() {
  const rows = await supabaseRequest<WorkflowRow[]>("/rest/v1/workflows?select=*&status=neq.archived&order=updated_at.desc");
  return rows.map(toWorkflow);
}

export async function createWorkflow(input: { description: string; tags: string[]; title: string }) {
  const title = cleanText(input.title, 120);
  const description = cleanText(input.description, 600);
  const tags = cleanTags(input.tags);
  const snapshot = createEmptySnapshot(title);
  const rows = await supabaseRequest<WorkflowRow[]>("/rest/v1/workflows?select=*", {
    body: JSON.stringify([{ description, snapshot, tags, title }]),
    headers: { Prefer: "return=representation" },
    method: "POST",
  });

  return toWorkflow(rows[0]);
}

export async function updateWorkflow(id: string, payload: WorkflowPayload) {
  assertUuid(id);
  const body: WorkflowPayload = {};
  if (payload.title !== undefined) body.title = cleanText(payload.title, 120);
  if (payload.description !== undefined) body.description = cleanText(payload.description, 600);
  if (payload.tags !== undefined) body.tags = cleanTags(payload.tags);
  if (payload.status !== undefined) body.status = payload.status;
  if (payload.snapshot !== undefined) body.snapshot = cleanSnapshot(payload.snapshot);

  const rows = await supabaseRequest<WorkflowRow[]>(`/rest/v1/workflows?id=eq.${encodeURIComponent(id)}&select=*`, {
    body: JSON.stringify(body),
    headers: { Prefer: "return=representation" },
    method: "PATCH",
  });

  if (!rows[0]) throw new Error("Workflow nao encontrado ou sem permissao.");
  return toWorkflow(rows[0]);
}

export async function listWorkflowFiles(workflowId: string) {
  assertUuid(workflowId);
  const rows = await supabaseRequest<WorkflowFileRow[]>(
    `/rest/v1/workflow_files?workflow_id=eq.${encodeURIComponent(workflowId)}&select=*&order=created_at.desc`
  );
  return rows.map(toWorkflowFile);
}

export async function uploadWorkflowFile(workflowId: string, file: File) {
  assertUuid(workflowId);
  validateFile(file);

  const fileId = crypto.randomUUID();
  const originalName = cleanFileName(file.name);
  const storagePath = `${workflowId}/${fileId}/${originalName}`;
  await supabaseRequest(`/storage/v1/object/${WORKFLOW_BUCKET}/${encodeStoragePath(storagePath)}`, {
    body: file,
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      "x-upsert": "false",
    },
    method: "POST",
  });

  const rows = await supabaseRequest<WorkflowFileRow[]>("/rest/v1/workflow_files?select=*", {
    body: JSON.stringify([{
      id: fileId,
      mime_type: file.type || "application/octet-stream",
      original_name: originalName,
      size_bytes: file.size,
      storage_path: storagePath,
      workflow_id: workflowId,
    }]),
    headers: { Prefer: "return=representation" },
    method: "POST",
  });

  return toWorkflowFile(rows[0]);
}

export function workflowFileUrl(storagePath: string) {
  return `${requireSupabaseUrl()}/storage/v1/object/authenticated/${WORKFLOW_BUCKET}/${encodeStoragePath(storagePath)}`;
}

async function supabaseRequest<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const url = requireSupabaseUrl();
  const anonKey = requireAnonKey();
  const token = readSupabaseAccessToken();

  const response = await fetch(`${url}${path}`, {
    ...init,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
      ...(init?.body instanceof File ? {} : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { message?: string } | null;
    throw new Error(payload?.message || "Nao foi possivel sincronizar workflows com Supabase.");
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

function readSupabaseAccessToken() {
  if (typeof window === "undefined") return "";
  if (TOKEN_STORAGE_KEY) {
    const configured = parseTokenValue(window.localStorage.getItem(TOKEN_STORAGE_KEY));
    if (configured) return configured;
  }

  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (!key?.startsWith("sb-") || !key.endsWith("-auth-token")) continue;
    const token = parseTokenValue(window.localStorage.getItem(key));
    if (token) return token;
  }

  throw new Error("Sessao Supabase nao encontrada. Faça login novamente.");
}

function parseTokenValue(value: string | null) {
  if (!value) return "";
  try {
    const parsed = JSON.parse(value) as { access_token?: string; currentSession?: { access_token?: string } };
    return parsed.access_token ?? parsed.currentSession?.access_token ?? "";
  } catch {
    return value.startsWith("ey") ? value : "";
  }
}

function requireSupabaseUrl() {
  if (!SUPABASE_URL) throw new Error("NEXT_PUBLIC_SUPABASE_URL nao configurado.");
  return SUPABASE_URL.replace(/\/$/, "");
}

function requireAnonKey() {
  if (!SUPABASE_ANON_KEY) throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY nao configurado.");
  return SUPABASE_ANON_KEY;
}

function assertUuid(value: string) {
  if (!uuidPattern.test(value)) throw new Error("Identificador invalido.");
}

function cleanText(value: string, maxLength: number) {
  const normalized = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  if (!normalized) throw new Error("Campo obrigatorio.");
  return normalized.slice(0, maxLength);
}

function cleanTags(tags: string[]) {
  return tags
    .map((tag) => tag.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 12);
}

function cleanSnapshot(snapshot: WorkflowSnapshot): WorkflowSnapshot {
  return {
    edges: Array.isArray(snapshot.edges) ? snapshot.edges : [],
    nodes: Array.isArray(snapshot.nodes) ? snapshot.nodes : [],
    title: cleanText(snapshot.title || "Fluxo", 120),
  };
}

function createEmptySnapshot(title: string): WorkflowSnapshot {
  return { edges: [], nodes: [], title };
}

function validateFile(file: File) {
  if (file.size > maxFileSize) throw new Error("Arquivo maior que 50 MB.");
  if (file.type && !allowedMimeTypes.has(file.type)) throw new Error("Tipo de arquivo nao permitido.");
}

function cleanFileName(name: string) {
  return (name || "arquivo")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180) || "arquivo";
}

function encodeStoragePath(path: string) {
  return path.split("/").map(encodeURIComponent).join("/");
}

function toWorkflow(row: WorkflowRow): Workflow {
  return {
    createdAt: row.created_at,
    description: row.description,
    id: row.id,
    snapshot: row.snapshot,
    status: row.status,
    tags: row.tags ?? [],
    title: row.title,
    updatedAt: row.updated_at,
  };
}

function toWorkflowFile(row: WorkflowFileRow): WorkflowFile {
  return {
    createdAt: row.created_at,
    id: row.id,
    mimeType: row.mime_type,
    originalName: row.original_name,
    sizeBytes: row.size_bytes,
    storagePath: row.storage_path,
    workflowId: row.workflow_id,
  };
}
