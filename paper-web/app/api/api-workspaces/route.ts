import { NextRequest, NextResponse } from "next/server";

import type { ApiHeader, ApiWorkspaceAction, CredentialType, HttpMethod } from "@/features/apis/types";

type AuthUser = { id: string };
type DbCollection = { description: string; id: string; name: string };
type DbFolder = { collection_id: string; id: string; name: string };
type DbCredential = { id: string; name: string; type: CredentialType };
type DbItem = {
  auth_credential_id: string | null;
  body: string;
  collection_id: string;
  folder_id: string | null;
  id: string;
  method: HttpMethod | null;
  name: string;
  text_content: string;
  type: "TEXT" | "REQUEST";
  url: string | null;
};
type DbHeader = { item_id: string; key: string; value: string };

const maxBodyBytes = 750_000;
const methodOptions = ["GET", "POST", "PUT", "DELETE"] as const;
const credentialTypes = ["BEARER", "BASIC", "API_KEY", "OAUTH2", "CUSTOM"] as const;

export async function GET(request: NextRequest) {
  const user = await requireUser(request);
  if (!user.ok) return user.response;

  return NextResponse.json(await readWorkspace(user.user.id));
}

export async function POST(request: NextRequest) {
  const trusted = requireSameOrigin(request);
  if (!trusted.ok) return trusted.response;

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > maxBodyBytes) {
    return NextResponse.json({ message: "Payload muito grande." }, { status: 413 });
  }

  const user = await requireUser(request);
  if (!user.ok) return user.response;

  const payload = await request.json().catch(() => null) as ApiWorkspaceAction | null;
  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ message: "Payload invalido." }, { status: 400 });
  }

  try {
    await applyAction(user.user.id, payload);
    return NextResponse.json(await readWorkspace(user.user.id));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Nao foi possivel salvar.";
    return NextResponse.json({ message }, { status: 400 });
  }
}

async function requireUser(request: NextRequest): Promise<{ ok: true; user: AuthUser } | { ok: false; response: NextResponse }> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";
  const response = await fetch(`${apiUrl}/auth/me`, {
    cache: "no-store",
    headers: { cookie: request.headers.get("cookie") ?? "" },
  }).catch(() => null);

  if (!response?.ok) {
    return { ok: false, response: NextResponse.json({ message: "Sessao necessaria." }, { status: 401 }) };
  }

  const payload = await response.json() as { user?: AuthUser };
  if (!payload.user?.id) {
    return { ok: false, response: NextResponse.json({ message: "Sessao invalida." }, { status: 401 }) };
  }

  return { ok: true, user: payload.user };
}

function requireSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return { ok: false as const, response: NextResponse.json({ message: "Origem nao autorizada." }, { status: 403 }) };
  }
  return { ok: true as const };
}

async function readWorkspace(ownerUserId: string) {
  const [collections, folders, credentials] = await Promise.all([
    supabase<DbCollection[]>(`/rest/v1/api_collections?select=id,name,description&owner_user_id=eq.${encodeURIComponent(ownerUserId)}&order=created_at.asc`),
    supabase<DbFolder[]>(`/rest/v1/api_folders?select=id,collection_id,name&owner_user_id=eq.${encodeURIComponent(ownerUserId)}&order=created_at.asc`),
    supabase<DbCredential[]>(`/rest/v1/api_credentials?select=id,name,type&owner_user_id=eq.${encodeURIComponent(ownerUserId)}&order=created_at.asc`),
  ]);

  const collectionIds = collections.map((collection) => collection.id);
  const items = collectionIds.length
    ? await supabase<DbItem[]>(`/rest/v1/api_items?select=id,collection_id,folder_id,type,name,text_content,method,url,body,auth_credential_id&owner_user_id=eq.${encodeURIComponent(ownerUserId)}&collection_id=in.(${collectionIds.join(",")})&order=created_at.asc`)
    : [];
  const itemIds = items.map((item) => item.id);
  const headers = itemIds.length
    ? await supabase<DbHeader[]>(`/rest/v1/api_request_headers?select=item_id,key,value&owner_user_id=eq.${encodeURIComponent(ownerUserId)}&item_id=in.(${itemIds.join(",")})&order=created_at.asc`)
    : [];

  const headersByItem = new Map<string, ApiHeader[]>();
  headers.forEach((header) => {
    headersByItem.set(header.item_id, [...(headersByItem.get(header.item_id) ?? []), { key: header.key, value: header.value }]);
  });

  const mappedItems = items.map((item) => item.type === "TEXT"
    ? { content: item.text_content, folderId: item.folder_id, id: item.id, name: item.name, type: "text" as const }
    : {
        authId: item.auth_credential_id ?? "",
        body: item.body,
        folderId: item.folder_id,
        headers: headersByItem.get(item.id) ?? [],
        id: item.id,
        method: item.method ?? "GET",
        name: item.name,
        type: "request" as const,
        url: item.url ?? "",
      });

  return {
    collections: collections.map((collection) => ({
      description: collection.description,
      folders: folders
        .filter((folder) => folder.collection_id === collection.id)
        .map((folder) => ({
          id: folder.id,
          items: mappedItems.filter((item) => item.folderId === folder.id),
          name: folder.name,
        })),
      id: collection.id,
      items: mappedItems.filter((item) => item.folderId === null && items.find((dbItem) => dbItem.id === item.id)?.collection_id === collection.id),
      name: collection.name,
    })),
    credentials,
  };
}

async function applyAction(ownerUserId: string, payload: ApiWorkspaceAction) {
  if (payload.type === "createCollection") {
    await supabase("/rest/v1/api_collections", {
      body: JSON.stringify([{ description: cleanText(payload.description, 2000), name: requiredText(payload.name, 120), owner_user_id: ownerUserId }]),
      headers: { Prefer: "return=minimal" },
      method: "POST",
    });
    return;
  }

  if (payload.type === "createFolder") {
    await assertCollection(ownerUserId, payload.collectionId);
    await supabase("/rest/v1/api_folders", {
      body: JSON.stringify([{ collection_id: payload.collectionId, name: requiredText(payload.name, 120), owner_user_id: ownerUserId }]),
      headers: { Prefer: "return=minimal" },
      method: "POST",
    });
    return;
  }

  if (payload.type === "createCredential") {
    assertCredentialType(payload.credentialType);
    await supabase("/rest/v1/rpc/api_create_credential", {
      body: JSON.stringify({
        p_name: requiredText(payload.name, 120),
        p_owner_user_id: ownerUserId,
        p_secret: requiredText(payload.secret, 8000),
        p_type: payload.credentialType,
      }),
      method: "POST",
    });
    return;
  }

  if (payload.type === "createText") {
    await assertCollection(ownerUserId, payload.collectionId);
    if (payload.folderId) await assertFolder(ownerUserId, payload.collectionId, payload.folderId);
    await supabase("/rest/v1/api_items", {
      body: JSON.stringify([{
        collection_id: payload.collectionId,
        folder_id: payload.folderId,
        name: requiredText(payload.name, 160),
        owner_user_id: ownerUserId,
        text_content: cleanText(payload.content, 200000),
        type: "TEXT",
      }]),
      headers: { Prefer: "return=minimal" },
      method: "POST",
    });
    return;
  }

  if (payload.type === "createRequest") {
    await assertCollection(ownerUserId, payload.collectionId);
    if (payload.folderId) await assertFolder(ownerUserId, payload.collectionId, payload.folderId);
    if (payload.authId) await assertCredential(ownerUserId, payload.authId);
    assertMethod(payload.method);
    const url = assertUrl(payload.url);
    const headers = sanitizeHeaders(payload.headers);
    const [item] = await supabase<Array<{ id: string }>>("/rest/v1/api_items", {
      body: JSON.stringify([{
        auth_credential_id: payload.authId || null,
        body: cleanText(payload.body, 500000),
        collection_id: payload.collectionId,
        folder_id: payload.folderId,
        method: payload.method,
        name: requiredText(payload.name, 160),
        owner_user_id: ownerUserId,
        type: "REQUEST",
        url,
      }]),
      headers: { Prefer: "return=representation" },
      method: "POST",
    });

    if (headers.length) {
      await supabase("/rest/v1/api_request_headers", {
        body: JSON.stringify(headers.map((header) => ({ ...header, item_id: item.id, owner_user_id: ownerUserId }))),
        headers: { Prefer: "return=minimal" },
        method: "POST",
      });
    }
  }
}

async function assertCollection(ownerUserId: string, id: string) {
  const rows = await supabase<Array<{ id: string }>>(`/rest/v1/api_collections?select=id&id=eq.${encodeURIComponent(id)}&owner_user_id=eq.${encodeURIComponent(ownerUserId)}&limit=1`);
  if (!rows.length) throw new Error("Collection nao encontrada.");
}

async function assertFolder(ownerUserId: string, collectionId: string, id: string) {
  const rows = await supabase<Array<{ id: string }>>(`/rest/v1/api_folders?select=id&id=eq.${encodeURIComponent(id)}&collection_id=eq.${encodeURIComponent(collectionId)}&owner_user_id=eq.${encodeURIComponent(ownerUserId)}&limit=1`);
  if (!rows.length) throw new Error("Pasta nao encontrada.");
}

async function assertCredential(ownerUserId: string, id: string) {
  const rows = await supabase<Array<{ id: string }>>(`/rest/v1/api_credentials?select=id&id=eq.${encodeURIComponent(id)}&owner_user_id=eq.${encodeURIComponent(ownerUserId)}&limit=1`);
  if (!rows.length) throw new Error("Credencial nao encontrada.");
}

async function supabase<T = unknown>(path: string, init: RequestInit = {}) {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error("Supabase nao configurado no servidor.");

  const response = await fetch(`${url.replace(/\/$/, "")}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { message?: string } | null;
    throw new Error(payload?.message || "Erro no Supabase.");
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

function requiredText(value: unknown, max: number) {
  if (typeof value !== "string") throw new Error("Campo invalido.");
  const next = value.trim();
  if (!next || next.length > max) throw new Error("Campo invalido.");
  return next;
}

function cleanText(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.slice(0, max);
}

function assertMethod(method: unknown): asserts method is HttpMethod {
  if (!methodOptions.includes(method as HttpMethod)) throw new Error("Metodo invalido.");
}

function assertCredentialType(type: unknown): asserts type is CredentialType {
  if (!credentialTypes.includes(type as CredentialType)) throw new Error("Tipo de credencial invalido.");
}

function assertUrl(value: unknown) {
  const url = requiredText(value, 4000);
  const parsed = new URL(url);
  if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("URL invalida.");
  return parsed.toString();
}

function sanitizeHeaders(headers: unknown) {
  if (!Array.isArray(headers)) return [];
  return headers.flatMap((header) => {
    if (!header || typeof header !== "object") return [];
    const entry = header as { key?: unknown; value?: unknown };
    if (typeof entry.key !== "string" || typeof entry.value !== "string") return [];
    const key = entry.key.trim();
    if (!/^[A-Za-z0-9!#$%&'*+.^_`|~-]{1,120}$/.test(key)) return [];
    return [{ key, value: entry.value.slice(0, 4000) }];
  }).slice(0, 50);
}
