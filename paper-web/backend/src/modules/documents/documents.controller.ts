import type { Request, Response } from "express";
import { ZodError } from "zod";

import {
  createDocument,
  deleteDocument,
  getDocument,
  listDocuments,
  updateDocument,
} from "./documents.service";
import { documentSchema } from "./documents.validation";

export async function listDocumentsController(req: Request, res: Response) {
  const category = typeof req.query.category === "string" ? req.query.category : undefined;
  const search = typeof req.query.search === "string" ? req.query.search : undefined;
  res.json(await listDocuments(category, search));
}

export async function getDocumentController(req: Request, res: Response) {
  const document = await getDocument(String(req.params.id));

  if (!document) {
    res.status(404).json({ message: "Documento nao encontrado." });
    return;
  }

  res.json(document);
}

export async function createDocumentController(req: Request, res: Response) {
  try {
    const input = documentSchema.parse(req.body);
    res.status(201).json(await createDocument(input));
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({ message: "Dados invalidos.", issues: error.issues });
      return;
    }

    throw error;
  }
}

export async function updateDocumentController(req: Request, res: Response) {
  try {
    const input = documentSchema.parse(req.body);
    res.json(await updateDocument(String(req.params.id), input));
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({ message: "Dados invalidos.", issues: error.issues });
      return;
    }

    throw error;
  }
}

export async function deleteDocumentController(req: Request, res: Response) {
  await deleteDocument(String(req.params.id));
  res.status(204).end();
}
