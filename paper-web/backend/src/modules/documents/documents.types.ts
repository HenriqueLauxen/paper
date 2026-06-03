import type { z } from "zod";

import type { documentSchema } from "./documents.validation";

export type DocumentInput = z.infer<typeof documentSchema>;
