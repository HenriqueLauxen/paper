"use client";

import Image from "next/image";
import { Check, LogOut, Settings, WifiOff, X } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";

import { SidebarToggle } from "@/components/layout/sidebar-toggle";
import { logout } from "@/features/auth/auth.api";
import { avatarUrl, type SidebarGroup, type View } from "@/constants/navigation";
import { cn } from "@/lib/utils/cn";

export function Sidebar({
  activeView,
  groups,
  isSystemOffline,
  onNavigate,
  onToggle,
}: {
  activeView: View;
  groups: SidebarGroup[];
  isSystemOffline: boolean;
  onNavigate: (view: View) => void;
  onToggle: () => void;
}) {
  const [isConfirmingLogout, setIsConfirmingLogout] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <>
      <aside className="flex h-full w-56 border-r border-[#252525] bg-[#141414]">
        <div className="flex min-h-0 w-full flex-col">
          <div className="flex h-10 items-center justify-between px-3">
            <button
              className="-ml-1 flex min-w-0 items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-[#242424]"
              onClick={() => undefined}
              type="button"
            >
              <Image alt="Paper" className="size-4 shrink-0" height={16} src="/logo.svg" width={16} />
              <span className="truncate text-[13px] font-semibold">Paper</span>
            </button>
            <SidebarToggle isExpanded onClick={onToggle} />
          </div>

          <nav className="min-h-0 flex-1 overflow-y-auto px-2 py-1.5">
            {groups.map((group) => (
              <div className="mb-4" key={group.label}>
                <p className="mb-1.5 px-2 text-[11px] text-[#666]">{group.label}</p>
                <div className="space-y-px">
                  {group.items.map((item) => {
                    const Icon = item.icon;

                    return (
                      <button
                        className={cn(
                          "flex h-7 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] text-[#8A8A8A] transition-colors hover:bg-[#242424] hover:text-white",
                          isActiveView(activeView, item.view) && "bg-[#1C1C1C] text-white"
                        )}
                        key={item.label}
                        onClick={() => onNavigate(item.view)}
                        type="button"
                      >
                        <Icon className="size-[15px] shrink-0 text-[#777]" />
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="relative border-t border-[#252525] p-2.5">
            {isSystemOffline ? (
              <span
                className="absolute inset-x-2 bottom-full inline-flex h-6 items-center justify-center gap-1.5 rounded-t-md border border-b-0 border-red-400/40 bg-red-500/15 px-2 text-[11px] font-medium text-red-300"
                role="status"
              >
                <WifiOff className="size-3" />
                Offline
              </span>
            ) : null}
            {isConfirmingLogout ? (
              <div>
                <p className="mb-2 text-[13px] font-medium text-white">Deseja sair?</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    className="inline-flex h-7 items-center justify-center gap-1.5 rounded-md border border-red-400/50 bg-red-500/10 text-[12px] font-medium text-red-300 transition-colors hover:bg-red-500/20 hover:text-red-200"
                    onClick={() => {
                      void logout().finally(() => {
                        window.location.href = "/login";
                      });
                    }}
                    type="button"
                  >
                    <X className="size-3.5" />
                    Sair
                  </button>
                  <button
                    className="inline-flex h-7 items-center justify-center gap-1.5 rounded-md border border-emerald-500/50 bg-emerald-500/10 text-[12px] font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 hover:text-emerald-200"
                    onClick={() => setIsConfirmingLogout(false)}
                    type="button"
                  >
                    <Check className="size-3.5" />
                    Ficar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span
                    aria-label="Henrique"
                    className="size-7 rounded-full bg-cover bg-center"
                    role="img"
                    style={{ backgroundImage: `url(${avatarUrl})` }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] text-white">Henrique</p>
                    <p className="truncate text-[11px] text-[#8A8A8A]">Desenvolvedor</p>
                  </div>
                </div>
                <button
                  aria-label="Configuracoes"
                  className="grid size-7 shrink-0 place-items-center rounded-md text-[#8A8A8A] transition-colors hover:bg-[#242424] hover:text-white"
                  onClick={() => setIsSettingsOpen(true)}
                  type="button"
                >
                  <Settings className="size-3.5" />
                </button>
                <button
                  aria-label="Sair"
                  className="-ml-1 grid size-7 shrink-0 place-items-center rounded-md text-red-300 transition-colors hover:bg-red-500/10 hover:text-red-200"
                  onClick={() => setIsConfirmingLogout(true)}
                  type="button"
                >
                  <LogOut className="size-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {isSettingsOpen && typeof document !== "undefined"
        ? createPortal(<SettingsModal onClose={() => setIsSettingsOpen(false)} />, document.body)
        : null}
    </>
  );
}

function SettingsModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] bg-black/45 px-4 py-16 backdrop-blur-[1px]" onMouseDown={onClose}>
      <div
        aria-modal="true"
        className="mx-auto w-full max-w-[520px] overflow-hidden rounded-[8px] border border-[#303030] bg-[#181818] shadow-2xl shadow-black/60"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="flex h-11 items-center justify-between border-b border-[#252525] px-4">
          <div>
            <h2 className="text-[14px] font-medium text-white">Configuracoes</h2>
            <p className="text-[11px] text-[#777]">Preferencias do sistema</p>
          </div>
          <button
            aria-label="Fechar configuracoes"
            className="grid size-7 place-items-center rounded-md text-[#8A8A8A] transition-colors hover:bg-[#242424] hover:text-white"
            onClick={onClose}
            type="button"
          >
            <X className="size-3.5" />
          </button>
        </div>

        <div className="space-y-4 p-4">
          <section className="rounded-md border border-[#252525] p-3">
            <p className="text-[13px] font-medium text-white">Perfil</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-[12px] text-[#8A8A8A]">
                Nome
                <input
                  className="mt-1 h-8 w-full rounded-md border border-[#252525] bg-[#101010] px-2 text-[13px] text-white outline-none focus:border-[#3A3A3A]"
                  defaultValue="Henrique"
                />
              </label>
              <label className="text-[12px] text-[#8A8A8A]">
                Cargo
                <input
                  className="mt-1 h-8 w-full rounded-md border border-[#252525] bg-[#101010] px-2 text-[13px] text-white outline-none focus:border-[#3A3A3A]"
                  defaultValue="Desenvolvedor"
                />
              </label>
            </div>
          </section>

          <section className="rounded-md border border-[#252525] p-3">
            <p className="text-[13px] font-medium text-white">Interface</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-[12px] text-[#8A8A8A]">Modo compacto</span>
              <button
                className="h-6 rounded-md border border-[#3A3A3A] bg-[#242424] px-2 text-[12px] text-white"
                type="button"
              >
                Ativo
              </button>
            </div>
          </section>

          <div className="flex justify-end gap-2">
            <button
              className="h-7 rounded-md px-3 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#242424] hover:text-white"
              onClick={onClose}
              type="button"
            >
              Cancelar
            </button>
            <button
              className="h-7 rounded-md bg-[#6EA8FF] px-3 text-[12px] font-medium text-[#06111F] transition-colors hover:bg-[#8CBCFF]"
              onClick={onClose}
              type="button"
            >
              Salvar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function isActiveView(current: View, target: View) {
  if (current.type === target.type && current.type === "home") return true;
  if (current.type === "category" && target.type === "category") return current.category === target.category;
  if (current.type === "operational" && target.type === "operational") return current.page === target.page;
  return false;
}
