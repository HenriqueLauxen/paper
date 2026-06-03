import { mkdir, readFile, rm } from "node:fs/promises";

import { uploadDir } from "../../shared/utils/file-path";
import { findFileById, findFiles, insertFile, removeFile } from "./files.repository";

export async function ensureUploadDir() {
  await mkdir(uploadDir, { recursive: true });
}

export async function createFile(documentId: string, file: Express.Multer.File) {
  return insertFile(documentId, file);
}

export async function listFiles(documentId: string) {
  return findFiles(documentId);
}

export async function getFile(id: string) {
  return findFileById(id);
}

export async function getTextFile(id: string) {
  const file = await getFile(id);

  if (!file || !file.mimeType.includes("text")) return null;

  return {
    file,
    content: await readFile(file.path, "utf8"),
  };
}

export async function deleteFile(id: string) {
  const file = await removeFile(id);
  await rm(file.path, { force: true });
  return file;
}
