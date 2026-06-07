import { CheckCircle2, LoaderCircle, RefreshCw, WifiOff } from "lucide-react";

import type { ApiPageStatus } from "@/features/system/api/system-status.api";
import { cn } from "@/lib/utils/cn";

export function ApiStatusPanel({
  isRefreshing,
  lastCheckedAt,
  onRefresh,
  statuses,
}: {
  isRefreshing: boolean;
  lastCheckedAt: Date | null;
  onRefresh: () => void;
  statuses: ApiPageStatus[];
}) {
  const onlineCount = statuses.filter(({ status }) => status === "online").length;

  return (
    <section className="overflow-hidden rounded-lg border border-[#252525] bg-[#111]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252525] px-4 py-3.5">
        <div>
          <p className="text-[14px] font-medium text-white">Monitoramento das APIs</p>
          <p className="mt-1 text-[12px] text-[#777]">
            {onlineCount} de {statuses.length} paginas online
            {lastCheckedAt ? ` · Atualizado as ${formatTime(lastCheckedAt)}` : ""}
          </p>
        </div>
        <button
          aria-label="Atualizar status das APIs"
          className="inline-flex h-8 items-center gap-2 rounded-md border border-[#303030] px-2.5 text-[12px] text-[#A0A0A0] transition-colors hover:bg-[#1B1B1B] hover:text-white disabled:cursor-wait disabled:opacity-60"
          disabled={isRefreshing}
          onClick={onRefresh}
          type="button"
        >
          <RefreshCw className={cn("size-3.5", isRefreshing && "animate-spin")} />
          Atualizar
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3">
        {statuses.map((page) => (
          <div className="flex items-center gap-3 border-b border-r border-[#202020] px-4 py-4" key={page.label}>
            <StatusIcon status={page.status} />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-white">{page.label}</p>
              <p
                className={cn(
                  "mt-0.5 text-[11px]",
                  page.status === "online" && "text-emerald-400",
                  page.status === "offline" && "text-red-400",
                  page.status === "checking" && "text-[#777]"
                )}
              >
                {page.status === "checking" ? "Verificando" : page.status === "online" ? "Online" : "Offline"}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function StatusIcon({ status }: { status: ApiPageStatus["status"] }) {
  if (status === "online") {
    return <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />;
  }

  if (status === "offline") {
    return <WifiOff className="size-4 shrink-0 text-red-400" />;
  }

  return <LoaderCircle className="size-4 shrink-0 animate-spin text-[#777]" />;
}

function formatTime(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}
