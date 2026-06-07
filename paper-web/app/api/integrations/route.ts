import { type NextRequest } from "next/server";

import {
  PublicError,
  assertSameOrigin,
  createIntegrationRow,
  jsonError,
  readIntegrations,
  requireIntegrationAccess,
} from "@/features/integrations/server/integrations-api";

export async function GET(request: NextRequest) {
  const access = await requireIntegrationAccess(request, "read");
  if (access.error) return access.error;

  try {
    return Response.json(await readIntegrations());
  } catch {
    return jsonError("Não foi possível carregar integrações.", 500);
  }
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) return jsonError("Origem da requisição bloqueada.", 403);

  const access = await requireIntegrationAccess(request, "write");
  if (access.error) return access.error;

  try {
    const body = await request.json();
    return Response.json(await createIntegrationRow(access.user.id, body), { status: 201 });
  } catch (error) {
    if (error instanceof PublicError) return jsonError(error.message, error.status);
    return jsonError("Não foi possível criar a integração.", 500);
  }
}
