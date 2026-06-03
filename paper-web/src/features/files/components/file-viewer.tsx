import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { fileUrl } from "@/features/files/api/files.api";
import type { PaperFile } from "@/features/files/types/file.types";
import { formatFileSize } from "@/lib/utils/format-file-size";

export function FileViewer({
  file,
  onBack,
  textPreview,
}: {
  file: PaperFile;
  onBack: () => void;
  textPreview: string;
}) {
  const url = fileUrl(file.id);
  const isImage = file.mimeType.startsWith("image/");
  const isPdf = file.mimeType.includes("pdf");
  const isText = file.mimeType.includes("text");

  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-[#666]">Visualizador</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal">{file.originalName}</h1>
          <p className="mt-3 text-sm text-[#8A8A8A]">
            {file.mimeType} - {formatFileSize(file.size)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button className="border-[#252525] text-[#8A8A8A] hover:bg-[#1C1C1C] hover:text-white" onClick={onBack} variant="outline">
            Voltar
          </Button>
          <Button asChild className="bg-[#6EA8FF] text-[#06111F] hover:bg-[#8CBCFF]">
            <a href={url}>
              <Download className="size-4" />
              Download
            </a>
          </Button>
        </div>
      </section>

      <section className="border-t border-[#252525] pt-8">
        {isText ? (
          <pre className="max-h-[70vh] overflow-auto border border-[#252525] bg-[#101010] p-4 text-sm leading-7 text-[#D7D7D7]">
            {textPreview || "Carregando texto..."}
          </pre>
        ) : null}
        {isPdf || isImage ? (
          <iframe className="h-[70vh] w-full border border-[#252525] bg-[#101010]" src={url} title={file.originalName} />
        ) : null}
        {!isText && !isPdf && !isImage ? (
          <p className="max-w-2xl text-sm leading-7 text-[#8A8A8A]">
            Preview embutido para este tipo de arquivo ficou fora do MVP. Use download para abrir DOCX/XLSX no app adequado.
          </p>
        ) : null}
      </section>
    </>
  );
}
