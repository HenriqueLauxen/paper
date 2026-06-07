import { cookies } from "next/headers";

const accessCookie = "paper_access";

export async function requireUserId() {
  const token = (await cookies()).get(accessCookie)?.value;
  if (!token) throw new ApiError("Nao autenticado.", 401);

  const [header, payload, signature] = token.split(".");
  if (!header || !payload || !signature) throw new ApiError("Sessao invalida.", 401);

  const data = `${header}.${payload}`;
  const expected = await hmacSha256(data, jwtSecret());
  if (!timingSafeEqual(base64UrlToBytes(signature), expected)) throw new ApiError("Sessao invalida.", 401);

  const claims = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload))) as { exp?: number; sub?: string };
  if (!claims.sub || typeof claims.sub !== "string") throw new ApiError("Sessao invalida.", 401);
  if (claims.exp && claims.exp * 1000 < Date.now()) throw new ApiError("Sessao expirada.", 401);

  return claims.sub;
}

export class ApiError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

function jwtSecret() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error("JWT_SECRET deve ter pelo menos 32 caracteres.");
  return value;
}

async function hmacSha256(data: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { hash: "SHA-256", name: "HMAC" },
    false,
    ["sign"]
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)));
}

function base64UrlToBytes(value: string) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

function timingSafeEqual(left: Uint8Array, right: Uint8Array) {
  if (left.length !== right.length) return false;
  let result = 0;
  for (let index = 0; index < left.length; index += 1) result |= left[index] ^ right[index];
  return result === 0;
}
