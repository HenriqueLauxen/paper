import { NextResponse } from "next/server";

import { createSystemRow, listSystemsByOwner } from "@/lib/server/supabase";
import { ApiError, requireUserId } from "@/lib/server/auth";
import { assertText, handleApiError, optionalSafeUrl, requireTrustedOrigin, toSlug } from "@/lib/server/security";

const allowedIcons = new Set(["database", "server", "boxes", "code"]);

export async function GET() {
  try {
    const ownerId = await requireUserId();
    return NextResponse.json(await listSystemsByOwner(ownerId));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    requireTrustedOrigin(request);
    const ownerId = await requireUserId();
    const body = (await request.json()) as { icon?: unknown; logoUrl?: unknown; name?: unknown };
    const name = assertText(body.name, "Nome", 80);
    const icon = assertText(body.icon, "Icone", 32);
    const logoUrl = optionalSafeUrl(body.logoUrl);
    if (!allowedIcons.has(icon)) throw new ApiError("Icone invalido.");

    const systems = await listSystemsByOwner(ownerId);
    const slugBase = toSlug(name);
    let slug = slugBase;
    let suffix = 2;
    while (systems.some((system) => system.slug === slug)) slug = `${slugBase}-${suffix++}`;

    return NextResponse.json(await createSystemRow(ownerId, { icon, logoUrl, name, slug }), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
