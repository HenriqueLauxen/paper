import { NextResponse, type NextRequest } from "next/server";

import type { IntegrationItem, PaperIntegration } from "@/features/integrations/types";
import type { OperationalFlow } from "@/features/operations/types";
import { API_URL } from "@/lib/api/client";

type AuthUser = {
  id: string;
  role: string | null;
  status: string;
};

type IntegrationRow = {
  created_at: string;
  icon: string;
  id: string;
  name: string;
};

type FolderRow = {
  id: string;
  integration_id: string;
  name: string;
};

type ItemRow = {
  content: string | null;
  description: string | null;
  folder_id: string;
  id: string;
  integration_id: string;
  item_type: "text" | "upload" | "workflow";
  mime_type: string | null;
  name: string;
  size_bytes: number | null;
  storage_path: string | null;
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const iconPattern = /^[A-Za-z][A-Za-z0-9]{0,63}$/;
const allowedMimeTypes = new Set([
  "application/json",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/csv",
  "text/markdown",
  "text/plain",
]);

const maxFileSize = 25 * 1024 * 1024;
const bucket = "integration-files";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ message }, { status });
}

export function assertSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  const allowed = new Set([request.nextUrl.origin]);
  if (process.env.FRONTEND_URL) allowed.add(process.env.FRONTEND_URL);

  return allowed.has(origin);
}

export function isUuid(value: string) {
  return uuidPattern.test(value);
}

export async function requireIntegrationAccess(request: NextRequest, mode: "read" | "write") {
  const cookie = request.headers.get("cookie") ?? "";
  const authResponse = await fetch(`${API_URL}/auth/me`, {
    cache: "no-store",
    headers: { cookie },
  }).catch(() => null);

  if (!authResponse?.ok) return { error: jsonError("Sessão inválida.", 401) };

  const payload = await authResponse.json().catch(() => null) as { user?: AuthUser } | null;
  const user = payload?.user;
  if (!user?.id || !isUuid(user.id) || user.status !== "active") return { error: jsonError("Sessão inválida.", 401) };

  const profile = await supabaseRest<AuthUser[]>(
    `/app_users?select=id,role,status&id=eq.${encodeURIComponent(user.id)}&limit=1`
  );
  const row = profile[0];
  if (!row || row.status !== "active") return { error: jsonError("Usuário sem acesso.", 403) };
  if (row.role === "developer") return { user: row };

  const permission = await supabaseRest<Array<{ user_id: string }>>(
    `/app_user_screen_permissions?select=user_id&user_id=eq.${encodeURIComponent(user.id)}&screen=eq.integrations&limit=1`
  );
  const hasAccess = permission.length > 0;
  const canWrite = row.role === "contributor" && hasAccess;

  if (mode === "read" && hasAccess) return { user: row };
  if (mode === "write" && canWrite) return { user: row };

  return { error: jsonError("Usuário sem permissão para Integrações.", 403) };
}

export async function supabaseRest<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${requiredEnv("SUPABASE_URL")}/rest/v1${path}`;
  const key = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const message = await response.text().catch(() => "");
    throw new Error(message || "Falha ao chamar Supabase.");
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function readIntegrations() {
  const [integrations, folders, items] = await Promise.all([
    supabaseRest<IntegrationRow[]>("/integrations?select=id,name,icon,created_at&archived_at=is.null&order=created_at.desc"),
    supabaseRest<FolderRow[]>("/integration_folders?select=id,integration_id,name&order=position.asc,created_at.asc"),
    supabaseRest<ItemRow[]>("/integration_items?select=id,integration_id,folder_id,item_type,name,content,description,storage_path,mime_type,size_bytes&order=created_at.desc"),
  ]);

  return integrations.map((integration): PaperIntegration => ({
    folders: folders
      .filter((folder) => folder.integration_id === integration.id)
      .map((folder) => ({
        id: folder.id,
        items: items
          .filter((item) => item.folder_id === folder.id)
          .map(toIntegrationItem),
        name: folder.name,
      })),
    icon: integration.icon,
    id: integration.id,
    name: integration.name,
  }));
}

export async function createIntegrationRow(userId: string, body: unknown) {
  const payload = body as { icon?: unknown; name?: unknown };
  const name = cleanText(payload.name, 2, 120, "Nome da integração inválido.");
  const icon = typeof payload.icon === "string" && iconPattern.test(payload.icon) ? payload.icon : "Link2";

  const [row] = await supabaseRest<IntegrationRow[]>("/integrations?select=id,name,icon,created_at", {
    body: JSON.stringify([{ created_by: userId, icon, name }]),
    headers: { Prefer: "return=representation" },
    method: "POST",
  });

  return { folders: [], icon: row.icon, id: row.id, name: row.name } satisfies PaperIntegration;
}

export async function createFolderRow(userId: string, integrationId: string, body: unknown) {
  const payload = body as { name?: unknown };
  const name = cleanText(payload.name, 1, 120, "Nome da pasta inválido.");
  await assertIntegrationExists(integrationId);

  const [row] = await supabaseRest<FolderRow[]>("/integration_folders?select=id,name,integration_id", {
    body: JSON.stringify([{ created_by: userId, integration_id: integrationId, name }]),
    headers: { Prefer: "return=representation" },
    method: "POST",
  });

  return { id: row.id, items: [], name: row.name };
}

export async function createTextItem(userId: string, integrationId: string, body: unknown) {
  const payload = body as { content?: unknown; folderId?: unknown; name?: unknown };
  const folderId = requireUuid(payload.folderId, "Pasta inválida.");
  const name = cleanText(payload.name, 1, 160, "Nome do texto inválido.");
  const content = cleanText(payload.content ?? "", 0, 100000, "Conteúdo inválido.");
  await assertFolder(integrationId, folderId);

  return insertItem(userId, {
    content,
    folder_id: folderId,
    integration_id: integrationId,
    item_type: "text",
    name,
  });
}

export async function createWorkflowItem(userId: string, integrationId: string, body: unknown) {
  const payload = body as { description?: unknown; folderId?: unknown; name?: unknown };
  const folderId = requireUuid(payload.folderId, "Pasta inválida.");
  const name = cleanText(payload.name, 1, 160, "Nome do workflow inválido.");
  const description = cleanText(payload.description ?? "", 0, 2000, "Descrição inválida.");
  await assertFolder(integrationId, folderId);

  const item = await insertItem(userId, {
    description,
    folder_id: folderId,
    integration_id: integrationId,
    item_type: "workflow",
    name,
  });

  return item;
}

export async function uploadFileItem(userId: string, integrationId: string, formData: FormData) {
  const folderId = requireUuid(formData.get("folderId"), "Pasta inválida.");
  const file = formData.get("file");
  if (!(file instanceof File)) throw new PublicError("Arquivo inválido.");
  if (file.size <= 0 || file.size > maxFileSize) throw new PublicError("Arquivo excede o limite de 25MB.");

  const mimeType = file.type || "application/octet-stream";
  if (!allowedMimeTypes.has(mimeType)) throw new PublicError("Tipo de arquivo não permitido.");

  await assertFolder(integrationId, folderId);

  const itemId = crypto.randomUUID();
  const fileName = safeFileName(file.name);
  const storagePath = `${integrationId}/${folderId}/${itemId}/${fileName}`;

  await uploadStorageObject(storagePath, file, mimeType);

  try {
    const [row] = await supabaseRest<ItemRow[]>("/integration_items?select=id,integration_id,folder_id,item_type,name,content,description,storage_path,mime_type,size_bytes", {
      body: JSON.stringify([{
        created_by: userId,
        folder_id: folderId,
        id: itemId,
        integration_id: integrationId,
        item_type: "upload",
        mime_type: mimeType,
        name: cleanText(file.name, 1, 160, "Nome do arquivo inválido."),
        size_bytes: file.size,
        storage_path: storagePath,
      }]),
      headers: { Prefer: "return=representation" },
      method: "POST",
    });
    return toIntegrationItem(row);
  } catch (error) {
    await deleteStorageObject(storagePath).catch(() => undefined);
    throw error;
  }
}

export function toOperationalFlow(item: IntegrationItem, integrationName: string): OperationalFlow | null {
  if (item.type !== "workflow") return null;
  return {
    description: item.description || `Workflow da integração ${integrationName}.`,
    id: item.id,
    tags: ["Integração", integrationName],
    title: item.name,
  };
}

async function insertItem(userId: string, row: Record<string, unknown>) {
  const [item] = await supabaseRest<ItemRow[]>("/integration_items?select=id,integration_id,folder_id,item_type,name,content,description,storage_path,mime_type,size_bytes", {
    body: JSON.stringify([{ ...row, created_by: userId }]),
    headers: { Prefer: "return=representation" },
    method: "POST",
  });
  return toIntegrationItem(item);
}

function toIntegrationItem(item: ItemRow): IntegrationItem {
  if (item.item_type === "text") return { content: item.content ?? "", id: item.id, name: item.name, type: "text" };
  if (item.item_type === "workflow") return { description: item.description ?? "", id: item.id, name: item.name, type: "workflow" };
  return {
    id: item.id,
    mimeType: item.mime_type ?? "application/octet-stream",
    name: item.name,
    size: item.size_bytes ?? 0,
    type: "upload",
  };
}

async function assertIntegrationExists(integrationId: string) {
  const rows = await supabaseRest<Array<{ id: string }>>(`/integrations?select=id&id=eq.${encodeURIComponent(integrationId)}&archived_at=is.null&limit=1`);
  if (rows.length === 0) throw new PublicError("Integração não encontrada.", 404);
}

async function assertFolder(integrationId: string, folderId: string) {
  await assertIntegrationExists(integrationId);
  const rows = await supabaseRest<Array<{ id: string }>>(`/integration_folders?select=id&id=eq.${encodeURIComponent(folderId)}&integration_id=eq.${encodeURIComponent(integrationId)}&limit=1`);
  if (rows.length === 0) throw new PublicError("Pasta não encontrada.", 404);
}

async function uploadStorageObject(path: string, file: File, mimeType: string) {
  const key = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
  const response = await fetch(`${requiredEnv("SUPABASE_URL")}/storage/v1/object/${bucket}/${path}`, {
    body: await file.arrayBuffer(),
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": mimeType,
      "x-upsert": "false",
    },
  });

  if (!response.ok) throw new Error(await response.text());
}

async function deleteStorageObject(path: string) {
  const key = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
  await fetch(`${requiredEnv("SUPABASE_URL")}/storage/v1/object/${bucket}/${path}`, {
    body: JSON.stringify({ prefixes: [path] }),
    method: "DELETE",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
  });
}

function cleanText(value: unknown, min: number, max: number, message: string) {
  if (typeof value !== "string") throw new PublicError(message);
  const text = value.trim();
  if (text.length < min || text.length > max || /[\u0000-\u001f\u007f]/.test(text)) throw new PublicError(message);
  return text;
}

function requireUuid(value: unknown, message: string) {
  if (typeof value !== "string" || !isUuid(value)) throw new PublicError(message);
  return value;
}

function safeFileName(value: string) {
  const normalized = value.normalize("NFKD").replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 150);
  return normalized || "arquivo";
}

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Variável ${name} não configurada.`);
  return value.replace(/\/$/, "");
}

export class PublicError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
