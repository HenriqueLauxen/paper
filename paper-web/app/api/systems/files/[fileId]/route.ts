import { requireUserId } from "@/lib/server/auth";
import { handleApiError } from "@/lib/server/security";
import { findFile, getObject } from "@/lib/server/supabase";

export async function GET(_request: Request, { params }: { params: Promise<{ fileId: string }> }) {
  try {
    const ownerId = await requireUserId();
    const { fileId } = await params;
    const file = await findFile(ownerId, decodeURIComponent(fileId));
    if (!file) return Response.json({ message: "Arquivo nao encontrado." }, { status: 404 });

    const object = await getObject(file.storage_path);
    return new Response(object.body, {
      headers: {
        "Content-Disposition": `inline; filename="${file.name.replace(/"/g, "")}"`,
        "Content-Type": file.mime_type,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
