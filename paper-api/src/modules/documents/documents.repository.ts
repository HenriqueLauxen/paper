import { prisma } from "../../shared/database/prisma";
import type { DocumentInput } from "./documents.types";

export function findDocuments(category?: string, search?: string) {
  return prisma.document.findMany({
    include: { files: { orderBy: { createdAt: "desc" } } },
    orderBy: { updatedAt: "desc" },
    where: {
      category: category ? { equals: category } : undefined,
      OR: search
        ? [
            { title: { contains: search } },
            { description: { contains: search } },
            { content: { contains: search } },
          ]
        : undefined,
    },
  });
}

export function findDocumentById(id: string) {
  return prisma.document.findUnique({
    include: { files: { orderBy: { createdAt: "desc" } } },
    where: { id },
  });
}

export function insertDocument(input: DocumentInput) {
  return prisma.document.create({ data: input });
}

export function saveDocument(id: string, input: DocumentInput) {
  return prisma.document.update({ data: input, where: { id } });
}

export function removeDocument(id: string) {
  return prisma.document.delete({ where: { id } });
}

export function countDocuments() {
  return prisma.document.count();
}

export function insertSeedDocuments(data: DocumentInput[]) {
  return prisma.document.createMany({ data });
}
