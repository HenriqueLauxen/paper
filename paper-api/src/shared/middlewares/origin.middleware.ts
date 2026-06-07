import type { NextFunction, Request, Response } from "express";

export function requireTrustedOrigin(req: Request, res: Response, next: NextFunction) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    next();
    return;
  }

  const origin = req.get("origin");
  const trustedOrigin = process.env.FRONTEND_URL ?? "http://localhost:3000";
  if (origin && origin !== trustedOrigin) {
    res.status(403).json({ message: "Origem nao autorizada." });
    return;
  }

  next();
}
