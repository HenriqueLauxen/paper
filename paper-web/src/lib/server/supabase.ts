import { ApiError } from "@/lib/server/auth";

const bucket = process.env.SUPABASE_SYSTEMS_BUCKET || "system-files";

type SystemRow = {
  created_at: string;
  icon: string;
  id: string;
  logo_url: string | null;
  name: string;
  slug: string;
};

type FolderRow = {
  id: string;
  name: string;
  system_id: string;
};

type FileRow = {
  content: string | null;
  created_at: string;
  folder_id: string | null;
  id: string;
  mime_type: string;
  name: string;
  preview_path: string | null;
  size: number;
  storage_path: string;
  system_id: string;
};

export type SystemPayload = {
  files: Array<{
    content?: string;
    folderId: string | null;
    id: string;
    mimeType: string;
    name: string;
    previewUrl?: string;
    size: number;
  }>;
  folders: Array<{ id: string; name: string }>;
  icon: string;
  logoUrl: string;
  name: string;
  slug: string;
};

export async function listSystemsByOwner(ownerId: string) {
  const [systems, folders, files] = await Promise.all([
    rest<SystemRow[]>(`/systems?owner_id=eq.${encodeURIComponent(ownerId)}&select=id,name,slug,icon,logo_url,created_at&order=created_at.asc`),
    rest<FolderRow[]>(`/system_folders?owner_id=eq.${encodeURIComponent(ownerId)}&select=id,system_id,name&order=created_at.asc`),
    rest<FileRow[]>(`/system_files?owner_id=eq.${encodeURIComponent(ownerId)}&select=id,system_id,folder_id,name,mime_type,size,storage_path,preview_path,content,created_at&order=created_at.desc`),
  ]);

  return systems.map((system) => toPayload(system, folders, files));
}

export async function findSystemBySlug(ownerId: string, slug: string) {
  const systems = await rest<SystemRow[]>(
    `/systems?owner_id=eq.${encodeURIComponent(ownerId)}&slug=eq.${encodeURIComponent(slug)}&select=id,name,slug,icon,logo_url,created_at&limit=1`
  );
  return systems[0] ?? null;
}

export async function createSystemRow(ownerId: string, input: { icon: string; logoUrl: string; name: string; slug: string }) {
  const rows = await rest<SystemRow[]>("/systems?select=id,name,slug,icon,logo_url,created_at", {
    body: JSON.stringify({
      icon: input.icon,
      logo_url: input.logoUrl || null,
      name: input.name,
      owner_id: ownerId,
      slug: input.slug,
    }),
    headers: { Prefer: "return=representation" },
    method: "POST",
  });

  return toPayload(rows[0], [], []);
}

export async function createFolderRow(ownerId: string, systemId: string, name: string) {
  await rest("/system_folders", {
    body: JSON.stringify({ name, owner_id: ownerId, system_id: systemId }),
    method: "POST",
  });
}

export async function createFileRow(input: {
  content?: string;
  folderId: string | null;
  mimeType: string;
  name: string;
  ownerId: string;
  previewPath?: string;
  size: number;
  storagePath: string;
  systemId: string;
}) {
  await rest("/system_files", {
    body: JSON.stringify({
      content: input.content ?? null,
      folder_id: input.folderId,
      mime_type: input.mimeType,
      name: input.name,
      owner_id: input.ownerId,
      preview_path: input.previewPath ?? null,
      size: input.size,
      storage_path: input.storagePath,
      system_id: input.systemId,
    }),
    method: "POST",
  });
}

export async function findFolder(ownerId: string, systemId: string, folderId: string) {
  const rows = await rest<FolderRow[]>(
    `/system_folders?owner_id=eq.${encodeURIComponent(ownerId)}&system_id=eq.${encodeURIComponent(systemId)}&id=eq.${encodeURIComponent(folderId)}&select=id,name,system_id&limit=1`
  );
  return rows[0] ?? null;
}

export async function findFile(ownerId: string, fileId: string) {
  const rows = await rest<FileRow[]>(
    `/system_files?owner_id=eq.${encodeURIComponent(ownerId)}&id=eq.${encodeURIComponent(fileId)}&select=id,system_id,folder_id,name,mime_type,size,storage_path,preview_path,content,created_at&limit=1`
  );
  return rows[0] ?? null;
}

export async function uploadObject(path: string, bytes: Blob | Uint8Array, mimeType: string) {
  let body: Blob;
  if (bytes instanceof Blob) {
    body = bytes;
  } else {
    body = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], { type: mimeType });
  }
  const response = await fetch(`${supabaseUrl()}/storage/v1/object/${bucket}/${encodePath(path)}`, {
    body,
    headers: {
      Authorization: `Bearer ${serviceKey()}`,
      "Content-Type": mimeType,
      apikey: serviceKey(),
    },
    method: "POST",
  });

  if (!response.ok) throw new ApiError("Nao foi possivel salvar arquivo no storage.", 502);
}

export async function getObject(path: string) {
  const response = await fetch(`${supabaseUrl()}/storage/v1/object/${bucket}/${encodePath(path)}`, {
    headers: {
      Authorization: `Bearer ${serviceKey()}`,
      apikey: serviceKey(),
    },
  });

  if (!response.ok) throw new ApiError("Arquivo nao encontrado.", 404);
  return response;
}

export function storagePath(ownerId: string, systemId: string, fileName: string) {
  const extension = fileName.includes(".") ? fileName.slice(fileName.lastIndexOf(".")).toLowerCase() : "";
  return `${ownerId}/${systemId}/${crypto.randomUUID()}${extension}`;
}

async function rest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${supabaseUrl()}/rest/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${serviceKey()}`,
      "Content-Type": "application/json",
      apikey: serviceKey(),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const payload = await response.text().catch(() => "");
    console.error("Supabase REST error", response.status, payload);
    throw new ApiError("Erro ao acessar Supabase.", 502);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

function toPayload(system: SystemRow, folders: FolderRow[], files: FileRow[]): SystemPayload {
  return {
    files: files
      .filter((file) => file.system_id === system.id)
      .map((file) => ({
        content: file.content ?? undefined,
        folderId: file.folder_id,
        id: file.id,
        mimeType: file.mime_type,
        name: file.name,
        previewUrl: file.preview_path ? `/api/systems/files/${encodeURIComponent(file.id)}` : undefined,
        size: file.size,
      })),
    folders: folders.filter((folder) => folder.system_id === system.id).map((folder) => ({ id: folder.id, name: folder.name })),
    icon: system.icon,
    logoUrl: system.logo_url ?? "",
    name: system.name,
    slug: system.slug,
  };
}

function supabaseUrl() {
  const value = process.env.SUPABASE_URL;
  if (!value) throw new Error("SUPABASE_URL nao configurado.");
  return value.replace(/\/$/, "");
}

function serviceKey() {
  const value = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!value) throw new Error("SUPABASE_SERVICE_ROLE_KEY nao configurado.");
  return value;
}

function encodePath(path: string) {
  return path.split("/").map(encodeURIComponent).join("/");
}
