import crypto from "node:crypto";
import path from "node:path";

import multer from "multer";

import { allowedExtensions } from "../../modules/files/files.validation";
import { uploadDir } from "../utils/file-path";

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${crypto.randomUUID()}${extension}`;
    callback(null, safeName);
  },
});

export const upload = multer({
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (!allowedExtensions.has(extension)) {
      callback(new Error("Tipo de arquivo nao permitido."));
      return;
    }

    callback(null, true);
  },
  limits: { fileSize: 20 * 1024 * 1024 },
  storage,
});
