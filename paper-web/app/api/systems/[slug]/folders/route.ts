import { NextResponse } from "next/server";

import { requireUserId } from "@/lib/server/auth";
import { assertText, handleApiError, requireTrustedOrigin } from "@/lib/server/security";
import { createFolderRow, findSystemBySlug, listSystemsByOwner } from "@/lib/server/supabase";

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    requireTrustedOrigin(request);
    const ownerId = await requireUserId();
    const { slug } = await params;
    const system = await findSystemBySlug(ownerId, decodeURIComponent(slug));
    if (!system) return NextResponse.json({ message: "Sistema nao encontrado." }, { status: 404 });

    const body = (await request.json()) as { name?: unknown };
    const name = assertText(body.name, "Nome da pasta", 80);
    await createFolderRow(ownerId, system.id, name);

    const systems = await listSystemsByOwner(ownerId);
    return NextResponse.json(systems.find((item) => item.slug === system.slug), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
