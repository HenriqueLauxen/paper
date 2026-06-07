import { Router } from "express";
import { z, ZodError } from "zod";

import { hashPassword } from "../auth/auth.security";
import { publicUser } from "../auth/auth.service";
import { prisma } from "../../shared/database/prisma";

export const adminRouter = Router();

const approvalSchema = z.object({
  role: z.string().trim().min(1).max(50),
  screenPermissions: z.array(z.string().trim().min(1).max(50)).default([]),
});

adminRouter.get("/access-requests", async (_req, res) => {
  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" }, where: { status: "PENDING" } });
  res.json(users.map(publicUser));
});

adminRouter.post("/access-requests/:id/approve", async (req, res, next) => {
  try {
    const input = approvalSchema.parse(req.body);
    const pending = await prisma.user.findFirst({ where: { id: String(req.params.id), status: "PENDING" } });
    if (!pending) return void res.status(404).json({ message: "Solicitacao nao encontrada." });

    const user = await prisma.user.update({
      data: {
        mustChangePassword: true,
        passwordHash: await hashPassword(pending.username),
        role: input.role,
        screenPermissions: input.screenPermissions,
        status: "ACTIVE",
      },
      where: { id: pending.id },
    });
    res.json(publicUser(user));
  } catch (error) {
    if (error instanceof ZodError) return void res.status(400).json({ message: "Dados invalidos." });
    next(error);
  }
});

adminRouter.post("/access-requests/:id/reject", async (req, res) => {
  const result = await prisma.user.updateMany({
    data: { status: "REJECTED" },
    where: { id: String(req.params.id), status: "PENDING" },
  });
  if (!result.count) return void res.status(404).json({ message: "Solicitacao nao encontrada." });
  res.status(204).end();
});

adminRouter.get("/password-requests", async (_req, res) => {
  res.json(
    await prisma.passwordRequest.findMany({
      include: { user: { select: { id: true, name: true, username: true } } },
      orderBy: { createdAt: "asc" },
      where: { status: "PENDING" },
    })
  );
});

adminRouter.post("/password-requests/:id/resolve", async (req, res) => {
  const request = await prisma.passwordRequest.findFirst({
    include: { user: true },
    where: { id: String(req.params.id), status: "PENDING" },
  });
  if (!request) return void res.status(404).json({ message: "Solicitacao nao encontrada." });

  await prisma.$transaction([
    prisma.passwordRequest.update({
      data: { resolvedAt: new Date(), status: "RESOLVED" },
      where: { id: request.id },
    }),
    prisma.user.update({
      data: { mustChangePassword: true, passwordHash: await hashPassword(request.user.username) },
      where: { id: request.userId },
    }),
    prisma.authSession.updateMany({ data: { revokedAt: new Date() }, where: { userId: request.userId } }),
  ]);
  res.status(204).end();
});
