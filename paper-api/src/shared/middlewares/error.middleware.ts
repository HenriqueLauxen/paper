import type { NextFunction, Request, Response } from "express";

export function errorMiddleware(
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  void _next;
  console.error(error);
  res.status(500).json({ message: error.message || "Erro interno." });
}
