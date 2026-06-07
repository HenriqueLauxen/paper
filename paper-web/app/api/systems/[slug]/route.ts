import { NextResponse } from "next/server";

import { requireUserId } from "@/lib/server/auth";
import { handleApiError } from "@/lib/server/security";
import { findSystemBySlug, listSystemsByOwner } from "@/lib/server/supabase";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const ownerId = await requireUserId();
    const { slug } = await params;
    const system = await findSystemBySlug(ownerId, decodeURIComponent(slug));
    if (!system) return NextResponse.json({ message: "Sistema nao encontrado." }, { status: 404 });

    const systems = await listSystemsByOwner(ownerId);
    return NextResponse.json(systems.find((item) => item.slug === system.slug));
  } catch (error) {
    return handleApiError(error);
  }
}
