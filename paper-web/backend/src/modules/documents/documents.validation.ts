import { z } from "zod";

export const documentSchema = z.object({
  title: z.string().min(1),
  description: z.string().default(""),
  content: z.string().default(""),
  category: z.string().min(1),
  tags: z.array(z.string()).default([]),
  author: z.string().min(1).default("Henrique"),
});
