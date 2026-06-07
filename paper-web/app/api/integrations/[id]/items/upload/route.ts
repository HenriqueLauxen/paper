import { type NextRequest } from "next/server";

import {
  PublicError,
  assertSameOrigin,
  isUuid,
  jsonError,
  requireIntegrationAccess,
  uploadFileItem,
} from "@/features/integrations/server/integrations-api";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!assertSameOrigin(request)) return jsonError("Origem da requisição bloqueada.", 403);

  const { id } = await params;
  if (!isUuid(id)) return jsonError("Integração inválida.");

  const access = await requireIntegrationAccess(request, "write");
  if (access.error) return access.error;

  try {
    const formData = await request.formData();
    return Response.json(await uploadFileItem(access.user.id, id, formData), { status: 201 });
  } catch (error) {
    if (error instanceof PublicError) return jsonError(error.message, error.status);
    return jsonError("Não foi possível enviar o arquivo.", 500);
  }
}
