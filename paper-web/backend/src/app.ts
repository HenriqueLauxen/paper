import cors from "cors";
import express from "express";

import { documentsRouter } from "./modules/documents/documents.routes";
import { filesRouter } from "./modules/files/files.routes";
import { errorMiddleware } from "./shared/middlewares/error.middleware";

export const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL ?? "http://localhost:3000" }));
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/documents", documentsRouter);
app.use(filesRouter);
app.use(errorMiddleware);
