import type { ApiPageStatus } from "@/features/system/api/system-status.api";
import { ApiStatusPanel } from "@/features/system/components/api-status-panel";

export function HomeView({
  apiStatuses,
  isRefreshingApiStatuses,
  lastApiCheckAt,
  onRefreshApiStatuses,
}: {
  apiStatuses: ApiPageStatus[];
  isRefreshingApiStatuses: boolean;
  lastApiCheckAt: Date | null;
  onRefreshApiStatuses: () => void;
}) {
  return (
    <>
      <section>
        <h1 className="text-[32px] font-semibold leading-none tracking-normal">Home</h1>
        <p className="mt-3 text-[13px] text-[#8A8A8A]">Acompanhe a disponibilidade das principais paginas do Paper.</p>
      </section>

      <ApiStatusPanel
        isRefreshing={isRefreshingApiStatuses}
        lastCheckedAt={lastApiCheckAt}
        onRefresh={onRefreshApiStatuses}
        statuses={apiStatuses}
      />
    </>
  );
}
