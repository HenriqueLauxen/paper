import { type NextRequest } from "next/server";

import {
  PublicError,
  assertSameOrigin,
  createWorkflowItem,
  isUuid,
  jsonError,
  requireIntegrationAccess,
} from "@/features/integrations/server/integrations-api";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!assertSameOrigin(request)) return jsonError("Origem da requisição bloqueada.", 403);

  const { id } = await params;
  if (!isUuid(id)) return jsonError("Integração inválida.");

  const access = await requireIntegrationAccess(request, "write");
  if (access.error) return access.error;

  try {
    const body = await request.json();
    return Response.json(await createWorkflowItem(access.user.id, id, body), { status: 201 });
  } catch (error) {
    if (error instanceof PublicError) return jsonError(error.message, error.status);
    return jsonError("Não foi possível criar o workflow.", 500);
  }
}
