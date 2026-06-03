import path from "node:path";

import type { Request, Response } from "express";

import { createFile, deleteFile, getFile, getTextFile, listFiles } from "./files.service";

export async function uploadFileController(req: Request, res: Response) {
  if (!req.file) {
    res.status(400).json({ message: "Arquivo obrigatorio." });
    return;
  }

  res.status(201).json(await createFile(String(req.params.id), req.file));
}

export async function listFilesController(req: Request, res: Response) {
  res.json(await listFiles(String(req.params.id)));
}

export async function getTextFileController(req: Request, res: Response) {
  const result = await getTextFile(String(req.params.id));

  if (!result) {
    res.status(404).json({ message: "Texto nao encontrado." });
    return;
  }

  res.type("text/plain").send(result.content);
}

export async function getFileController(req: Request, res: Response) {
  const file = await getFile(String(req.params.id));

  if (!file) {
    res.status(404).json({ message: "Arquivo nao encontrado." });
    return;
  }

  res.setHeader("Content-Type", file.mimeType);
  res.setHeader("Content-Disposition", `inline; filename="${file.originalName}"`);
  res.sendFile(path.resolve(file.path));
}

export async function deleteFileController(req: Request, res: Response) {
  await deleteFile(String(req.params.id));
  res.status(204).end();
}
