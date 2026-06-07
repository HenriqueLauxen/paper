import { prisma } from "../../shared/database/prisma";
import {
  hashPassword,
  hashRefreshToken,
  newRefreshToken,
  refreshExpiresAt,
  signAccessToken,
  verifyPassword,
} from "./auth.security";

export function publicUser(user: {
  id: string;
  mustChangePassword: boolean;
  name: string;
  role: string | null;
  status: string;
  username: string;
}) {
  return {
    id: user.id,
    mustChangePassword: user.mustChangePassword,
    name: user.name,
    role: user.role,
    status: user.status,
    username: user.username,
  };
}

export async function createSession(userId: string) {
  const refreshToken = newRefreshToken();
  await prisma.authSession.create({
    data: { expiresAt: refreshExpiresAt(), refreshHash: hashRefreshToken(refreshToken), userId },
  });
  return { accessToken: await signAccessToken(userId), refreshToken };
}

export async function rotateSession(refreshToken: string) {
  const session = await prisma.authSession.findUnique({
    include: { user: true },
    where: { refreshHash: hashRefreshToken(refreshToken) },
  });
  if (!session || session.revokedAt || session.expiresAt <= new Date() || session.user.status !== "ACTIVE") return null;

  const nextRefreshToken = newRefreshToken();
  await prisma.authSession.update({
    data: { expiresAt: refreshExpiresAt(), refreshHash: hashRefreshToken(nextRefreshToken) },
    where: { id: session.id },
  });
  return { accessToken: await signAccessToken(session.userId), refreshToken: nextRefreshToken, user: session.user };
}

export async function authenticate(username: string, password: string) {
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user?.passwordHash || user.status !== "ACTIVE" || !(await verifyPassword(user.passwordHash, password))) return null;
  return { session: await createSession(user.id), user };
}

export async function requestRegistration(name: string, username: string) {
  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) return false;
  await prisma.user.create({ data: { name, username } });
  return true;
}

export async function requestPasswordReset(username: string) {
  const user = await prisma.user.findUnique({ where: { username } });
  if (user?.status === "ACTIVE") {
    const pending = await prisma.passwordRequest.findFirst({ where: { status: "PENDING", userId: user.id } });
    if (!pending) await prisma.passwordRequest.create({ data: { userId: user.id } });
  }
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.passwordHash || !(await verifyPassword(user.passwordHash, currentPassword))) return false;
  await prisma.$transaction([
    prisma.user.update({
      data: { mustChangePassword: false, passwordHash: await hashPassword(newPassword) },
      where: { id: userId },
    }),
    prisma.authSession.updateMany({ data: { revokedAt: new Date() }, where: { userId } }),
  ]);
  return true;
}

export async function ensureBootstrapAdmin() {
  const username = process.env.ADMIN_USERNAME?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password || password.length < 8) return;
  await prisma.user.upsert({
    create: {
      mustChangePassword: true,
      name: process.env.ADMIN_NAME?.trim() || "Administrador",
      passwordHash: await hashPassword(password),
      role: "Desenvolvedor",
      status: "ACTIVE",
      username,
    },
    update: {},
    where: { username },
  });
}
