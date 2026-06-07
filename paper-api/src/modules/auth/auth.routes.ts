import { Router, type Response } from "express";
import rateLimit from "express-rate-limit";
import { ZodError } from "zod";

import { prisma } from "../../shared/database/prisma";
import { requireAuth, type AuthRequest } from "../../shared/middlewares/auth.middleware";
import { clearSessionCookies, hashRefreshToken, refreshCookie, sessionCookies } from "./auth.security";
import {
  authenticate,
  changePassword,
  publicUser,
  requestPasswordReset,
  requestRegistration,
  rotateSession,
} from "./auth.service";
import { changePasswordSchema, forgotPasswordSchema, loginSchema, registrationSchema } from "./auth.validation";

export const authRouter = Router();
const authLimiter = rateLimit({ limit: 10, standardHeaders: true, windowMs: 15 * 60 * 1000 });

function setSessionCookies(res: Response, accessToken: string, refreshToken: string) {
  const cookies = sessionCookies(accessToken, refreshToken);
  res.cookie(cookies.access.name, cookies.access.value, cookies.access.options);
  res.cookie(cookies.refresh.name, cookies.refresh.value, cookies.refresh.options);
}

authRouter.post("/login", authLimiter, async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const result = await authenticate(input.username, input.password);
    if (!result) {
      res.status(401).json({ message: "Usuario ou senha invalidos." });
      return;
    }
    setSessionCookies(res, result.session.accessToken, result.session.refreshToken);
    res.json({ user: publicUser(result.user) });
  } catch (error) {
    if (error instanceof ZodError) return void res.status(400).json({ message: "Dados invalidos." });
    next(error);
  }
});

authRouter.post("/register", authLimiter, async (req, res, next) => {
  try {
    const input = registrationSchema.parse(req.body);
    if (!(await requestRegistration(input.name, input.username))) {
      res.status(409).json({ message: "Username indisponivel." });
      return;
    }
    res.status(202).json({ message: "Solicitacao enviada para triagem." });
  } catch (error) {
    if (error instanceof ZodError) return void res.status(400).json({ message: "Dados invalidos." });
    next(error);
  }
});

authRouter.post("/forgot-password", authLimiter, async (req, res, next) => {
  try {
    const { username } = forgotPasswordSchema.parse(req.body);
    await requestPasswordReset(username);
    res.status(202).json({ message: "Se o usuario existir, a solicitacao sera encaminhada." });
  } catch (error) {
    if (error instanceof ZodError) return void res.status(400).json({ message: "Dados invalidos." });
    next(error);
  }
});

authRouter.post("/refresh", authLimiter, async (req, res, next) => {
  try {
    const token = req.cookies?.[refreshCookie];
    const result = token ? await rotateSession(token) : null;
    if (!result) return void res.status(401).json({ message: "Sessao expirada." });
    setSessionCookies(res, result.accessToken, result.refreshToken);
    res.json({ user: publicUser(result.user) });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/logout", async (req, res, next) => {
  try {
    const token = req.cookies?.[refreshCookie];
    if (token) {
      await prisma.authSession.updateMany({
        data: { revokedAt: new Date() },
        where: { refreshHash: hashRefreshToken(token) },
      });
    }
    const cookies = clearSessionCookies();
    res.clearCookie(cookies.accessCookie, cookies.options);
    res.clearCookie(cookies.refreshCookie, cookies.options);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: (req as AuthRequest).auth.userId } });
  if (!user || user.status !== "ACTIVE") return void res.status(401).json({ message: "Acesso indisponivel." });
  res.json({ user: publicUser(user) });
});

authRouter.post("/change-password", requireAuth, async (req, res, next) => {
  try {
    const input = changePasswordSchema.parse(req.body);
    if (!(await changePassword((req as AuthRequest).auth.userId, input.currentPassword, input.newPassword))) {
      return void res.status(400).json({ message: "Senha atual invalida." });
    }
    const cookies = clearSessionCookies();
    res.clearCookie(cookies.accessCookie, cookies.options);
    res.clearCookie(cookies.refreshCookie, cookies.options);
    res.status(204).end();
  } catch (error) {
    if (error instanceof ZodError) return void res.status(400).json({ message: "Dados invalidos." });
    next(error);
  }
});
