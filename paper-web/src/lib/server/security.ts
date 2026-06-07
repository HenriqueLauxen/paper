import { NextResponse } from "next/server";

import { ApiError } from "@/lib/server/auth";

export function requireTrustedOrigin(request: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return;

  const origin = request.headers.get("origin");
  const trustedOrigin = process.env.FRONTEND_URL ?? "http://localhost:3000";
  if (!origin || origin !== trustedOrigin) throw new ApiError("Origem nao autorizada.", 403);
}

export function handleApiError(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json({ message: error.message }, { status: error.status });
  }

  console.error(error);
  return NextResponse.json({ message: "Erro interno." }, { status: 500 });
}

export function assertText(value: unknown, field: string, maxLength: number) {
  if (typeof value !== "string") throw new ApiError(`${field} invalido.`);
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) throw new ApiError(`${field} invalido.`);
  return trimmed;
}

export function optionalSafeUrl(value: unknown) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string" || value.length > 2048) throw new ApiError("URL de logo invalida.");

  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("invalid protocol");
    return url.toString();
  } catch {
    throw new ApiError("URL de logo invalida.");
  }
}

export function toSlug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "sistema";
}

export function safeFileName(value: string) {
  const name = value.normalize("NFKC").replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-").replace(/\s+/g, " ").trim();
  if (!name || name.length > 120 || name === "." || name === "..") throw new ApiError("Nome de arquivo invalido.");
  return name;
}
