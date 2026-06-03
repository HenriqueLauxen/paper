import { prisma } from "../../shared/database/prisma";

export function insertFile(documentId: string, file: Express.Multer.File) {
  return prisma.file.create({
    data: {
      documentId,
      originalName: file.originalname,
      storedName: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      path: file.path,
    },
  });
}

export function findFiles(documentId: string) {
  return prisma.file.findMany({
    orderBy: { createdAt: "desc" },
    where: { documentId },
  });
}

export function findFileById(id: string) {
  return prisma.file.findUnique({ where: { id } });
}

export function removeFile(id: string) {
  return prisma.file.delete({ where: { id } });
}
