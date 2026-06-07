import { API_URL } from "@/lib/api/client";

export type ApiPageStatus = {
  label: string;
  path: string;
  status: "checking" | "online" | "offline";
};

const monitoredPages = [
  { label: "Sistema", path: "/health" },
  { label: "Sistemas", path: "/documents?category=Sistemas" },
  { label: "APIs", path: "/documents?category=API" },
  { label: "Integracoes", path: "/documents?category=Integrac%C3%A3o" },
  { label: "Setores", path: "/documents?category=Setor" },
];

export function initialApiPageStatuses(): ApiPageStatus[] {
  return monitoredPages.map((page) => ({ ...page, status: "checking" }));
}

export async function checkApiPageStatuses(): Promise<ApiPageStatus[]> {
  return Promise.all(
    monitoredPages.map(async (page): Promise<ApiPageStatus> => {
      try {
        const response = await fetch(`${API_URL}${page.path}`, {
          cache: "no-store",
          signal: AbortSignal.timeout(5000),
        });

        return { ...page, status: response.ok ? "online" : "offline" };
      } catch {
        return { ...page, status: "offline" };
      }
    })
  );
}
