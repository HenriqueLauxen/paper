import { createHash, randomBytes } from "node:crypto";

import argon2 from "argon2";
import { jwtVerify, SignJWT } from "jose";

const accessCookie = "paper_access";
const refreshCookie = "paper_refresh";
const accessTtlSeconds = 15 * 60;
const refreshTtlSeconds = 7 * 24 * 60 * 60;

function jwtSecret() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error("JWT_SECRET deve ter pelo menos 32 caracteres.");
  return new TextEncoder().encode(value);
}

export function hashPassword(password: string) {
  return argon2.hash(password, { type: argon2.argon2id });
}

export function verifyPassword(hash: string, password: string) {
  return argon2.verify(hash, password);
}

export function newRefreshToken() {
  return randomBytes(48).toString("base64url");
}

export function hashRefreshToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function signAccessToken(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${accessTtlSeconds}s`)
    .sign(jwtSecret());
}

export async function readAccessToken(token: string) {
  const result = await jwtVerify(token, jwtSecret(), { algorithms: ["HS256"] });
  if (!result.payload.sub) throw new Error("Token sem usuario.");
  return result.payload.sub;
}

export function sessionCookies(accessToken: string, refreshToken: string) {
  const secure = process.env.NODE_ENV === "production";
  const common = { httpOnly: true, sameSite: "lax" as const, secure, path: "/" };

  return {
    access: { name: accessCookie, value: accessToken, options: { ...common, maxAge: accessTtlSeconds * 1000 } },
    refresh: { name: refreshCookie, value: refreshToken, options: { ...common, maxAge: refreshTtlSeconds * 1000 } },
  };
}

export function clearSessionCookies() {
  const secure = process.env.NODE_ENV === "production";
  return {
    accessCookie,
    refreshCookie,
    options: { httpOnly: true, sameSite: "lax" as const, secure, path: "/" },
  };
}

export function refreshExpiresAt() {
  return new Date(Date.now() + refreshTtlSeconds * 1000);
}

export { accessCookie, refreshCookie };
