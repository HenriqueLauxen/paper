import type { View } from "@/constants/navigation";
import { cn } from "@/lib/utils/cn";

export function PageLoadingView({ view }: { view: View }) {
  if (view.type === "document") return <DocumentLoading />;
  if (view.type === "file") return <FileLoading />;
  if (view.type === "home") return <HomeLoading />;
  if (view.type === "system") return <CollectionLoading title={view.slug} />;

  return <CollectionLoading title={view.type === "category" ? view.category : operationalLabels[view.page] ?? view.page} />;
}

function HomeLoading() {
  return (
    <>
      <section>
        <Skeleton className="h-9 w-28" />
        <Skeleton className="mt-4 h-3 w-full max-w-md" />
      </section>
      <section className="overflow-hidden rounded-lg border border-[#252525] bg-[#111]">
        <div className="flex items-center justify-between border-b border-[#252525] px-4 py-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-52" />
          </div>
          <Skeleton className="h-8 w-20 rounded-md" />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div className="flex items-center gap-3 border-b border-r border-[#202020] px-4 py-4" key={index}>
              <Skeleton className="size-4 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-2.5 w-14" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function CollectionLoading({ title }: { title: string }) {
  return (
    <>
      <section className="flex items-center justify-between gap-4">
        <div>
          <p className="sr-only">Carregando {title}</p>
          <Skeleton className="h-8 w-36" />
        </div>
        <Skeleton className="h-7 w-28 rounded-md" />
      </section>
      <section className="border-t border-[#252525] pt-5">
        <Skeleton className="h-8 w-full max-w-lg rounded-md" />
        <div className="mt-5 divide-y divide-[#252525] rounded-md border border-[#252525]">
          {Array.from({ length: 5 }, (_, index) => (
            <div className="flex items-center justify-between gap-4 px-3 py-4" key={index}>
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3.5 w-2/5" />
                <Skeleton className="h-3 w-3/4" />
              </div>
              <Skeleton className="h-6 w-16 rounded-md" />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function DocumentLoading() {
  return (
    <>
      <section className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <div className="space-y-4">
          <Skeleton className="h-3 w-full max-w-md" />
          <Skeleton className="h-9 w-3/5" />
          <div className="space-y-2">
            <Skeleton className="h-3 w-full max-w-xl" />
            <Skeleton className="h-3 w-4/5 max-w-lg" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-5 w-16 rounded-md" />
            <Skeleton className="h-5 w-20 rounded-md" />
          </div>
        </div>
        <Skeleton className="h-8 w-32 rounded-md lg:ml-auto" />
      </section>
      {Array.from({ length: 3 }, (_, index) => (
        <section className="border-t border-[#252525] pt-6" key={index}>
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-3 h-4 w-44" />
          <div className="mt-5 space-y-2">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-11/12" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </section>
      ))}
    </>
  );
}

function FileLoading() {
  return (
    <>
      <section className="flex items-center justify-between gap-4">
        <Skeleton className="h-9 w-2/5" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-20 rounded-md" />
          <Skeleton className="h-9 w-24 rounded-md" />
        </div>
      </section>
      <section className="border-t border-[#252525] pt-8">
        <Skeleton className="h-[65vh] w-full rounded-md" />
      </section>
    </>
  );
}

function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded bg-[#202020]", className)} />;
}

const operationalLabels: Record<string, string> = {
  files: "Arquivos",
  flows: "Fluxos",
  users: "Usuarios",
};
