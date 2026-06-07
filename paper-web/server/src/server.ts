import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { createHash } from "node:crypto";

type AppRole = "developer" | "contributor" | "collaborator";
type AppScreen = "systems" | "apis" | "integrations" | "sectors";
type AppUserStatus = "active" | "pending" | "suspended";

type SupabaseAuthUser = {
  id: string;
  email?: string;
};

type AppUserRow = {
  id: string;
  must_change_password: boolean;
  name: string;
  role: AppRole;
  status: AppUserStatus;
  username: string;
};

type AuthenticatedRequest = Request & {
  appUser?: AppUserRow;
  accessToken?: string;
};

const app = express();
const port = Number(process.env.PORT ?? 3333);
const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3000";
const supabaseUrl = requiredEnv("SUPABASE_URL");
const supabaseAnonKey = requiredEnv("SUPABASE_ANON_KEY");
const supabaseServiceRoleKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
const authEmailDomain = process.env.SUPABASE_AUTH_EMAIL_DOMAIN ?? "paper.local";
const authUrl = `${supabaseUrl}/auth/v1`;
const restUrl = `${supabaseUrl}/rest/v1`;
const isProduction = process.env.NODE_ENV === "production";
const usernamePattern = /^[a-z0-9][a-z0-9._-]{2,31}$/;
const authAttempts = new Map<string, { count: number; resetAt: number }>();

app.disable("x-powered-by");
app.use(securityHeaders);
app.use(cors({ credentials: true, origin: frontendUrl }));
app.use(express.json({ limit: "16kb" }));

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.post("/auth/login", rateLimitAuth, asyncHandler(async (request, response) => {
  const username = normalizeUsername(readString(request.body?.username));
  const password = readString(request.body?.password);
  if (!username || !password) throw badRequest("Credenciais invalidas.");

  const appUser = await getAppUserByUsername(username);
  if (!appUser || appUser.status !== "active") throw unauthorized();

  const token = await supabaseAuth<{ access_token: string; refresh_token: string }>("/token?grant_type=password", {
    body: JSON.stringify({ email: usernameToEmail(username), password }),
    method: "POST",
  });

  setAuthCookies(response, token.access_token, token.refresh_token);
  await updateLastLogin(appUser.id);
  await recordAuthEvent("login_succeeded", appUser.id, username, request);

  response.json({ user: toAuthUser(appUser) });
}));

app.post("/auth/refresh", asyncHandler(async (request, response) => {
  const refreshToken = readCookie(request, "paper_refresh");
  if (!refreshToken) throw unauthorized();

  const token = await supabaseAuth<{ access_token: string; refresh_token: string }>("/token?grant_type=refresh_token", {
    body: JSON.stringify({ refresh_token: refreshToken }),
    method: "POST",
  });

  setAuthCookies(response, token.access_token, token.refresh_token);
  response.status(204).send();
}));

app.get("/auth/me", requireAuth, asyncHandler(async (request: AuthenticatedRequest, response) => {
  response.json({ user: toAuthUser(request.appUser!) });
}));

app.post("/auth/logout", requireAuthOptional, asyncHandler(async (request: AuthenticatedRequest, response) => {
  if (request.accessToken) {
    await fetch(`${authUrl}/logout`, {
      headers: authHeaders(request.accessToken),
      method: "POST",
    }).catch(() => undefined);
  }

  clearAuthCookies(response);
  response.status(204).send();
}));

app.post("/auth/change-password", requireAuth, asyncHandler(async (request: AuthenticatedRequest, response) => {
  const currentPassword = readString(request.body?.currentPassword);
  const newPassword = readString(request.body?.newPassword);
  if (!currentPassword || !isStrongPassword(newPassword)) throw badRequest("Senha invalida.");
  if (currentPassword === newPassword) throw badRequest("A nova senha deve ser diferente da senha atual.");

  await supabaseAuth("/token?grant_type=password", {
    body: JSON.stringify({ email: usernameToEmail(request.appUser!.username), password: currentPassword }),
    method: "POST",
  });

  await updateAuthUserPassword(request.appUser!.id, newPassword);
  await patchAppUser(request.appUser!.id, { must_change_password: false });
  await recordAuthEvent("password_changed", request.appUser!.id, request.appUser!.username, request);
  clearAuthCookies(response);
  response.status(204).send();
}));

app.post("/auth/register", rateLimitAuth, asyncHandler(async (request, response) => {
  const name = sanitizeName(readString(request.body?.name));
  const username = normalizeUsername(readString(request.body?.username));
  if (!name || !username) throw badRequest("Dados invalidos.");

  await insertAccessRequest("signup", username, name);
  response.json({ message: "Solicitacao enviada." });
}));

app.post("/auth/forgot-password", rateLimitAuth, asyncHandler(async (request, response) => {
  const username = normalizeUsername(readString(request.body?.username));
  if (!username) throw badRequest("Dados invalidos.");

  await insertAccessRequest("password_reset", username);
  await recordAuthEvent("password_reset_requested", null, username, request);
  response.json({ message: "Solicitacao enviada." });
}));

app.get("/users", requireDeveloper, asyncHandler(async (_request, response) => {
  const users = await rest<AppUserRow[]>("/app_users?select=id,name,username,role,status,must_change_password&order=name.asc");
  const permissions = await rest<Array<{ screen: AppScreen; user_id: string }>>("/app_user_screen_permissions?select=user_id,screen");

  response.json({
    users: users.map((user) => ({
      ...toAuthUser(user),
      permissions: permissions.filter((item) => item.user_id === user.id).map((item) => item.screen),
    })),
  });
}));

app.post("/users", requireDeveloper, asyncHandler(async (request: AuthenticatedRequest, response) => {
  const name = sanitizeName(readString(request.body?.name));
  const username = normalizeUsername(readString(request.body?.username));
  const role = normalizeRole(request.body?.role);
  const permissions = normalizeScreens(request.body?.permissions);
  if (!name || !username || !role) throw badRequest("Dados invalidos.");

  const created = await supabaseAdmin<{ id: string }>("/admin/users", {
    body: JSON.stringify({
      email: usernameToEmail(username),
      email_confirm: true,
      password: username,
      user_metadata: { name, username },
    }),
    method: "POST",
  });

  await rest("/app_users", {
    body: JSON.stringify({
      created_by: request.appUser!.id,
      id: created.id,
      must_change_password: true,
      name,
      role,
      status: "active",
      username,
    }),
    headers: { Prefer: "return=minimal" },
    method: "POST",
  });

  await replaceScreenPermissions(created.id, role === "developer" ? allScreens() : permissions, request.appUser!.id);
  await recordAuthEvent("user_created", created.id, username, request);
  response.status(201).json({ user: toAuthUser((await getAppUserById(created.id))!) });
}));

app.patch("/users/:id/role", requireDeveloper, asyncHandler(async (request: AuthenticatedRequest, response) => {
  const userId = routeParam(request, "id");
  const role = normalizeRole(request.body?.role);
  if (!role) throw badRequest("Cargo invalido.");

  await patchAppUser(userId, { role });
  if (role === "developer") await replaceScreenPermissions(userId, allScreens(), request.appUser!.id);

  const updated = await getAppUserById(userId);
  if (!updated) throw notFound();
  await recordAuthEvent("user_updated", updated.id, updated.username, request);
  response.json({ user: toAuthUser(updated) });
}));

app.put("/users/:id/screens", requireDeveloper, asyncHandler(async (request: AuthenticatedRequest, response) => {
  const userId = routeParam(request, "id");
  const permissions = normalizeScreens(request.body?.permissions);
  const target = await getAppUserById(userId);
  if (!target) throw notFound();

  await replaceScreenPermissions(target.id, target.role === "developer" ? allScreens() : permissions, request.appUser!.id);
  await recordAuthEvent("user_updated", target.id, target.username, request);
  response.status(204).send();
}));

app.post("/users/:id/password", requireDeveloper, asyncHandler(async (request: AuthenticatedRequest, response) => {
  const target = await getAppUserById(routeParam(request, "id"));
  if (!target) throw notFound();

  const password = readString(request.body?.password) || target.username;
  if (!isStrongPassword(password) && password !== target.username) throw badRequest("Senha invalida.");

  await updateAuthUserPassword(target.id, password);
  await patchAppUser(target.id, { must_change_password: true });
  await recordAuthEvent("password_changed", target.id, target.username, request);
  response.status(204).send();
}));

app.delete("/users/:id", requireDeveloper, asyncHandler(async (request: AuthenticatedRequest, response) => {
  const userId = routeParam(request, "id");
  if (userId === request.appUser!.id) throw badRequest("Voce nao pode excluir seu proprio usuario.");

  const target = await getAppUserById(userId);
  if (!target) throw notFound();

  await supabaseAdmin(`/admin/users/${encodeURIComponent(target.id)}`, { method: "DELETE" });
  await recordAuthEvent("user_deleted", target.id, target.username, request);
  response.status(204).send();
}));

app.use((error: Error, _request: Request, response: Response, next: NextFunction) => {
  void next;
  const status = error instanceof HttpError ? error.status : 500;
  const message = status === 500 ? "Erro interno." : error.message;
  if (status === 500) console.error(error);
  response.status(status).json({ message });
});

app.listen(port, () => {
  console.log(`Paper API running on http://localhost:${port}`);
});

async function requireAuth(request: AuthenticatedRequest, _response: Response, next: NextFunction) {
  try {
    const accessToken = readCookie(request, "paper_access");
    if (!accessToken) throw unauthorized();

    const authUser = await getSupabaseUser(accessToken);
    const appUser = await getAppUserById(authUser.id);
    if (!appUser || appUser.status !== "active") throw unauthorized();

    request.accessToken = accessToken;
    request.appUser = appUser;
    next();
  } catch (error) {
    next(error);
  }
}

async function requireAuthOptional(request: AuthenticatedRequest, _response: Response, next: NextFunction) {
  try {
    const accessToken = readCookie(request, "paper_access");
    if (accessToken) {
      request.accessToken = accessToken;
      const authUser = await getSupabaseUser(accessToken).catch(() => null);
      if (authUser) request.appUser = (await getAppUserById(authUser.id)) ?? undefined;
    }
    next();
  } catch {
    next();
  }
}

async function requireDeveloper(request: AuthenticatedRequest, response: Response, next: NextFunction) {
  await requireAuth(request, response, (error?: unknown) => {
    if (error) return next(error);
    if (request.appUser?.role !== "developer") return next(forbidden());
    return next();
  });
}

function securityHeaders(_request: Request, response: Response, next: NextFunction) {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  next();
}

function rateLimitAuth(request: Request, _response: Response, next: NextFunction) {
  const key = `${request.ip}:${request.path}`;
  const now = Date.now();
  const current = authAttempts.get(key);
  if (!current || current.resetAt <= now) {
    authAttempts.set(key, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  if (current.count >= 10) return next(new HttpError(429, "Muitas tentativas. Aguarde um minuto."));
  current.count += 1;
  return next();
}

async function getSupabaseUser(accessToken: string) {
  return supabaseAuth<SupabaseAuthUser>("/user", {
    headers: authHeaders(accessToken),
    method: "GET",
  });
}

async function getAppUserById(id: string) {
  const users = await rest<AppUserRow[]>(`/app_users?select=*&id=eq.${encodeURIComponent(id)}&limit=1`);
  return users[0] ?? null;
}

async function getAppUserByUsername(username: string) {
  const users = await rest<AppUserRow[]>(`/app_users?select=*&username=eq.${encodeURIComponent(username)}&limit=1`);
  return users[0] ?? null;
}

async function updateLastLogin(id: string) {
  await patchAppUser(id, { last_login_at: new Date().toISOString() });
}

async function patchAppUser(id: string, body: Record<string, unknown>) {
  await rest(`/app_users?id=eq.${encodeURIComponent(id)}`, {
    body: JSON.stringify(body),
    headers: { Prefer: "return=minimal" },
    method: "PATCH",
  });
}

async function replaceScreenPermissions(userId: string, permissions: AppScreen[], createdBy: string) {
  await rest(`/app_user_screen_permissions?user_id=eq.${encodeURIComponent(userId)}`, { method: "DELETE" });
  if (permissions.length === 0) return;

  await rest("/app_user_screen_permissions", {
    body: JSON.stringify(permissions.map((screen) => ({ created_by: createdBy, screen, user_id: userId }))),
    headers: { Prefer: "return=minimal" },
    method: "POST",
  });
}

async function updateAuthUserPassword(id: string, password: string) {
  await supabaseAdmin(`/admin/users/${encodeURIComponent(id)}`, {
    body: JSON.stringify({ password }),
    method: "PUT",
  });
}

async function insertAccessRequest(requestType: "password_reset" | "signup", username: string, name?: string) {
  await rest("/app_access_requests", {
    body: JSON.stringify({ name, request_type: requestType, username }),
    headers: { Prefer: "return=minimal" },
    method: "POST",
  });
}

async function recordAuthEvent(
  eventType: string,
  userId: null | string,
  username: null | string,
  request: Request,
) {
  await rest("/app_auth_events", {
    body: JSON.stringify({
      event_type: eventType,
      ip_hash: sha256(request.ip ?? ""),
      user_agent_hash: sha256(request.get("user-agent") ?? ""),
      user_id: userId,
      username,
    }),
    headers: { Prefer: "return=minimal" },
    method: "POST",
  }).catch(() => undefined);
}

async function supabaseAuth<T = unknown>(path: string, init: RequestInit = {}) {
  return supabaseFetch<T>(`${authUrl}${path}`, init, supabaseAnonKey);
}

async function supabaseAdmin<T = unknown>(path: string, init: RequestInit = {}) {
  return supabaseFetch<T>(`${authUrl}${path}`, init, supabaseServiceRoleKey);
}

async function rest<T = unknown>(path: string, init: RequestInit = {}) {
  return supabaseFetch<T>(`${restUrl}${path}`, init, supabaseServiceRoleKey);
}

async function supabaseFetch<T>(url: string, init: RequestInit, key: string): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      apikey: key,
      Authorization: `Bearer ${key}`,
      ...init.headers,
    },
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: string; msg?: string; message?: string } | null;
    throw new HttpError(response.status === 401 ? 401 : 400, payload?.message ?? payload?.msg ?? payload?.error ?? "Operacao recusada.");
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

function authHeaders(accessToken: string) {
  return {
    apikey: supabaseAnonKey,
    Authorization: `Bearer ${accessToken}`,
  };
}

function setAuthCookies(response: Response, accessToken: string, refreshToken: string) {
  setCookie(response, "paper_access", accessToken, 60 * 60);
  setCookie(response, "paper_refresh", refreshToken, 60 * 60 * 24 * 30);
}

function clearAuthCookies(response: Response) {
  setCookie(response, "paper_access", "", 0);
  setCookie(response, "paper_refresh", "", 0);
}

function setCookie(response: Response, name: string, value: string, maxAge: number) {
  response.cookie(name, value, {
    httpOnly: true,
    maxAge: maxAge * 1000,
    path: "/",
    sameSite: "lax",
    secure: isProduction,
  });
}

function readCookie(request: Request, name: string) {
  const cookies = request.headers.cookie?.split(";") ?? [];
  for (const cookie of cookies) {
    const [key, ...parts] = cookie.trim().split("=");
    if (key === name) return decodeURIComponent(parts.join("="));
  }
  return "";
}

function routeParam(request: Request, name: string) {
  const value = request.params[name];
  if (typeof value !== "string" || value.length === 0) throw badRequest("Parametro invalido.");
  return value;
}

function normalizeUsername(value: string) {
  const username = value.trim().toLowerCase();
  return usernamePattern.test(username) ? username : "";
}

function sanitizeName(value: string) {
  const name = value.trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name)) return "";
  return name;
}

function normalizeRole(value: unknown): AppRole | null {
  if (value === "developer" || value === "Desenvolvedor") return "developer";
  if (value === "contributor" || value === "Contribuidor") return "contributor";
  if (value === "collaborator" || value === "Colaborador") return "collaborator";
  return null;
}

function normalizeScreens(value: unknown): AppScreen[] {
  if (!Array.isArray(value)) return [];
  const screens = value.map((item) => {
    if (item === "systems" || item === "Sistemas") return "systems";
    if (item === "apis" || item === "APIs") return "apis";
    if (item === "integrations" || item === "Integracoes") return "integrations";
    if (item === "sectors" || item === "Setores") return "sectors";
    return null;
  }).filter(Boolean) as AppScreen[];
  return [...new Set(screens)];
}

function allScreens(): AppScreen[] {
  return ["systems", "apis", "integrations", "sectors"];
}

function isStrongPassword(value: string) {
  return value.length >= 8 && value.length <= 128;
}

function usernameToEmail(username: string) {
  return `${username}@${authEmailDomain}`;
}

function toAuthUser(user: AppUserRow) {
  return {
    id: user.id,
    mustChangePassword: user.must_change_password,
    name: user.name,
    role: user.role,
    status: user.status,
    username: user.username,
  };
}

function readString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} nao configurado.`);
  return value.replace(/\/$/, "");
}

function asyncHandler(handler: (request: Request, response: Response, next: NextFunction) => Promise<void>) {
  return (request: Request, response: Response, next: NextFunction) => {
    void handler(request, response, next).catch(next);
  };
}

function badRequest(message: string) {
  return new HttpError(400, message);
}

function forbidden() {
  return new HttpError(403, "Acesso negado.");
}

function notFound() {
  return new HttpError(404, "Registro nao encontrado.");
}

function unauthorized() {
  return new HttpError(401, "Credenciais invalidas.");
}

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
