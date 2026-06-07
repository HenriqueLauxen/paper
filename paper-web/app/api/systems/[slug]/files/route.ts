import { NextResponse } from "next/server";

import { ApiError, requireUserId } from "@/lib/server/auth";
import { assertText, handleApiError, requireTrustedOrigin, safeFileName } from "@/lib/server/security";
import { generatedFileBytes, generatedFileTypes, isAllowedUpload, isPreviewableImage, type GeneratedFileType } from "@/lib/server/system-files";
import {
  createFileRow,
  findFolder,
  findSystemBySlug,
  listSystemsByOwner,
  storagePath,
  uploadObject,
} from "@/lib/server/supabase";

const maxUploadBytes = 20 * 1024 * 1024;
const maxGeneratedContent = 250_000;

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    requireTrustedOrigin(request);
    const ownerId = await requireUserId();
    const { slug } = await params;
    const system = await findSystemBySlug(ownerId, decodeURIComponent(slug));
    if (!system) return NextResponse.json({ message: "Sistema nao encontrado." }, { status: 404 });

    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      await uploadFiles(request, ownerId, system.id);
    } else {
      await createGeneratedFile(request, ownerId, system.id);
    }

    const systems = await listSystemsByOwner(ownerId);
    return NextResponse.json(systems.find((item) => item.slug === system.slug), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

async function uploadFiles(request: Request, ownerId: string, systemId: string) {
  const form = await request.formData();
  const folderId = optionalFolderId(form.get("folderId"));
  if (folderId && !(await findFolder(ownerId, systemId, folderId))) throw new ApiError("Pasta invalida.");

  const files = form.getAll("files").filter((item): item is File => item instanceof File);
  if (files.length === 0 || files.length > 10) throw new ApiError("Envie entre 1 e 10 arquivos.");

  for (const file of files) {
    const name = safeFileName(file.name);
    const mimeType = file.type || "application/octet-stream";
    if (file.size <= 0 || file.size > maxUploadBytes) throw new ApiError("Arquivo excede o tamanho permitido.");
    if (!isAllowedUpload(name, mimeType)) throw new ApiError("Tipo de arquivo nao permitido.");

    const path = storagePath(ownerId, systemId, name);
    await uploadObject(path, file, mimeType);
    await createFileRow({
      folderId,
      mimeType,
      name,
      ownerId,
      previewPath: isPreviewableImage(mimeType, name) ? path : undefined,
      size: file.size,
      storagePath: path,
      systemId,
    });
  }
}

async function createGeneratedFile(request: Request, ownerId: string, systemId: string) {
  const body = (await request.json()) as { content?: unknown; folderId?: unknown; name?: unknown; type?: unknown };
  const folderId = assertText(body.folderId, "Pasta", 64);
  if (!(await findFolder(ownerId, systemId, folderId))) throw new ApiError("Pasta invalida.");

  const type = assertText(body.type, "Tipo", 16) as GeneratedFileType;
  const fileType = generatedFileTypes[type];
  if (!fileType) throw new ApiError("Tipo de arquivo invalido.");

  const rawContent = typeof body.content === "string" ? body.content : "";
  if (rawContent.length > maxGeneratedContent) throw new ApiError("Conteudo muito grande.");

  const baseName = safeFileName(assertText(body.name, "Nome do arquivo", 100));
  const name = baseName.toLowerCase().endsWith(fileType.extension) ? baseName : `${baseName}${fileType.extension}`;
  const bytes = generatedFileBytes(type, name, rawContent);
  const path = storagePath(ownerId, systemId, name);

  await uploadObject(path, bytes, fileType.mimeType);
  await createFileRow({
    content: type === "text" ? rawContent : undefined,
    folderId,
    mimeType: fileType.mimeType,
    name,
    ownerId,
    size: bytes.length,
    storagePath: path,
    systemId,
  });
}

function optionalFolderId(value: FormDataEntryValue | null) {
  if (value === null || value === "") return null;
  if (typeof value !== "string" || !/^[a-f0-9-]{20,64}$/i.test(value)) throw new ApiError("Pasta invalida.");
  return value;
}
