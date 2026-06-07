import { app } from "./app";
import { ensureBootstrapAdmin } from "./modules/auth/auth.service";
import { seedDocuments } from "./modules/documents/documents.service";
import { ensureUploadDir } from "./modules/files/files.service";

const port = Number(process.env.PORT ?? 3333);

async function main() {
  await ensureUploadDir();
  await ensureBootstrapAdmin();
  await seedDocuments();

  app.listen(port, () => {
    console.log(`Paper API running on http://localhost:${port}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
