import type { NextFunction, Request, Response } from "express";

import { accessCookie, readAccessToken } from "../../modules/auth/auth.security";

export type AuthRequest = Request & { auth: { userId: string } };

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.[accessCookie];
  if (!token) {
    res.status(401).json({ message: "Sessao necessaria." });
    return;
  }

  try {
    (req as AuthRequest).auth = { userId: await readAccessToken(token) };
    next();
  } catch {
    res.status(401).json({ message: "Sessao expirada." });
  }
}
