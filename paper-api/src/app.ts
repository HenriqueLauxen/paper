import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";

import { adminRouter } from "./modules/admin/admin.routes";
import { authRouter } from "./modules/auth/auth.routes";
import { documentsRouter } from "./modules/documents/documents.routes";
import { filesRouter } from "./modules/files/files.routes";
import { requireAuth } from "./shared/middlewares/auth.middleware";
import { requireAdmin } from "./shared/middlewares/admin.middleware";
import { errorMiddleware } from "./shared/middlewares/error.middleware";
import { requireTrustedOrigin } from "./shared/middlewares/origin.middleware";

export const app = express();

app.use(cors({ credentials: true, origin: process.env.FRONTEND_URL ?? "http://localhost:3000" }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(requireTrustedOrigin);

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/auth", authRouter);
app.use("/admin", requireAuth, requireAdmin, adminRouter);
app.use("/documents", requireAuth, documentsRouter);
app.use(requireAuth, filesRouter);
app.use(errorMiddleware);
