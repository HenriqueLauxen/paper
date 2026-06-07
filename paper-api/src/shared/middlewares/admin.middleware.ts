import type { NextFunction, Request, Response } from "express";

import { prisma } from "../database/prisma";
import type { AuthRequest } from "./auth.middleware";

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = await prisma.user.findUnique({ where: { id: (req as AuthRequest).auth.userId } });
  if (user?.role !== "Desenvolvedor" || user.status !== "ACTIVE") {
    res.status(403).json({ message: "Acesso administrativo necessario." });
    return;
  }
  next();
}
