import type { PaperFile } from "@/features/files/types/file.types";

export type FileEntry = {
  author: string;
  documentTitle: string;
  file: PaperFile;
  updatedAt: string;
};

export type OperationalFlow = {
  description: string;
  id: string;
  tags: string[];
  title: string;
};
