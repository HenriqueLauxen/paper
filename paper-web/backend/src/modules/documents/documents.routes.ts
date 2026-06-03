import { Router } from "express";

import {
  createDocumentController,
  deleteDocumentController,
  getDocumentController,
  listDocumentsController,
  updateDocumentController,
} from "./documents.controller";

export const documentsRouter = Router();

documentsRouter.get("/", async (req, res, next) => {
  try {
    await listDocumentsController(req, res);
  } catch (error) {
    next(error);
  }
});

documentsRouter.get("/:id", async (req, res, next) => {
  try {
    await getDocumentController(req, res);
  } catch (error) {
    next(error);
  }
});

documentsRouter.post("/", async (req, res, next) => {
  try {
    await createDocumentController(req, res);
  } catch (error) {
    next(error);
  }
});

documentsRouter.put("/:id", async (req, res, next) => {
  try {
    await updateDocumentController(req, res);
  } catch (error) {
    next(error);
  }
});

documentsRouter.delete("/:id", async (req, res, next) => {
  try {
    await deleteDocumentController(req, res);
  } catch (error) {
    next(error);
  }
});
