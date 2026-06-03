import { Router } from "express";

import {
  deleteFileController,
  getFileController,
  getTextFileController,
  listFilesController,
  uploadFileController,
} from "./files.controller";
import { upload } from "../../shared/middlewares/upload.middleware";

export const filesRouter = Router();

filesRouter.post("/documents/:id/files", upload.single("file"), async (req, res, next) => {
  try {
    await uploadFileController(req, res);
  } catch (error) {
    next(error);
  }
});

filesRouter.get("/documents/:id/files", async (req, res, next) => {
  try {
    await listFilesController(req, res);
  } catch (error) {
    next(error);
  }
});

filesRouter.get("/files/:id/text", async (req, res, next) => {
  try {
    await getTextFileController(req, res);
  } catch (error) {
    next(error);
  }
});

filesRouter.get("/files/:id", async (req, res, next) => {
  try {
    await getFileController(req, res);
  } catch (error) {
    next(error);
  }
});

filesRouter.delete("/files/:id", async (req, res, next) => {
  try {
    await deleteFileController(req, res);
  } catch (error) {
    next(error);
  }
});
