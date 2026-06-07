"use client";

import { useState } from "react";
import { Calendar, StickyNote, User } from "lucide-react";

import { EmptyText } from "@/features/documents/components/view-primitives";
import type { PaperDocument } from "@/features/documents/types/document.types";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format-date";

export function IntegrationDocumentView({ document, isLoading }: { document: PaperDocument | null; isLoading: boolean }) {
  const [viewMode, setViewMode] = useState<"overview" | "pdf">("overview");
  if (isLoading) return <EmptyText>Carregando integracão...</EmptyText>;
  if (!document) return <EmptyText>Integracão indisponivel.</EmptyText>;

  const year = new Date(document.createdAt).getFullYear();
  return (
    <section className="grid gap-8 lg:grid-cols-[180px_1fr]">
      <aside className="space-y-5 border-b border-[#252525] pb-5 lg:border-b-0 lg:pb-0">
        <div><p className="mb-1 flex items-center gap-2 text-[11px] text-[#666]"><Calendar className="size-3.5" />Ano</p><p className="text-[13px] text-white">{Number.isNaN(year) ? "Nao informado" : year}</p></div>
        <div><p className="mb-1 flex items-center gap-2 text-[11px] text-[#666]"><User className="size-3.5" />Autor</p><p className="text-[13px] text-white">{document.author}</p></div>
        <div><p className="mb-1 flex items-center gap-2 text-[11px] text-[#666]"><StickyNote className="size-3.5" />Anotacoes</p><p className="text-[12px] leading-5 text-[#8A8A8A]">Use este espaco para observacoes operacionais, impactos e dependencias da integracão.</p></div>
      </aside>
      <article className="min-w-0">
        <h1 className="text-[30px] font-semibold leading-tight tracking-normal text-white">{document.title}</h1>
        <p className="mt-3 max-w-2xl text-[14px] leading-6 text-[#B7B7B7]">{document.description}</p>
        <div className="mt-5 border-b border-[#252525]"><div className="flex gap-2">
          {(["overview", "pdf"] as const).map((item) => <button className={cn("h-8 px-3 text-[13px] font-medium text-[#8A8A8A] transition-colors hover:text-white", viewMode === item && "border-b border-white text-white")} key={item} onClick={() => setViewMode(item)} type="button">{item === "overview" ? "Overview" : "PDF"}</button>)}
        </div></div>
        {viewMode === "overview" ? <div className="mt-5 max-w-3xl whitespace-pre-wrap text-[14px] leading-7 text-[#E5E5E5]">{document.content}</div> : (
          <div className="mt-5 rounded-md border border-[#252525] bg-white p-4 text-[#1A1A1A]">
            <div className="mx-auto min-h-[520px] max-w-[520px] rounded-sm border border-[#D8D8D8] bg-white px-8 py-10 shadow-sm">
              <div className="mb-8 flex items-center justify-between text-[10px] text-[#666]"><span>Paper</span><span>{formatDate(document.updatedAt)}</span></div>
              <h2 className="text-center text-[18px] font-semibold leading-snug">{document.title}</h2>
              <p className="mt-4 text-center text-[11px] text-[#666]">{document.author}</p>
              <div className="mt-8 space-y-2"><span className="block h-2 w-full rounded-full bg-[#E5E5E5]" /><span className="block h-2 w-11/12 rounded-full bg-[#E5E5E5]" /><span className="block h-2 w-10/12 rounded-full bg-[#E5E5E5]" /><span className="block h-2 w-full rounded-full bg-[#E5E5E5]" /><span className="block h-2 w-8/12 rounded-full bg-[#E5E5E5]" /></div>
              <p className="mt-8 text-[12px] leading-6 text-[#333]">{document.description}</p>
            </div>
          </div>
        )}
      </article>
    </section>
  );
}
