"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { ArrowDown, ArrowUp, CornerDownLeft } from "lucide-react";

import { type SidebarGroup, type SidebarItem, type View } from "@/constants/navigation";
import { cn } from "@/lib/utils/cn";

type CommandItem = SidebarItem & {
  groupLabel: string;
};

export function CommandSearch({
  groups,
  onNavigate,
}: {
  groups: SidebarGroup[];
  onNavigate: (view: View) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredGroups = useMemo(
    () =>
      groups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => {
            const normalizedQuery = query.trim().toLowerCase();

            if (!normalizedQuery) return true;

            return `${group.label} ${item.label}`.toLowerCase().includes(normalizedQuery);
          }),
        }))
        .filter((group) => group.items.length > 0),
    [groups, query]
  );

  const flatItems = useMemo(
    () =>
      filteredGroups.flatMap((group) =>
        group.items.map((item) => ({
          ...item,
          groupLabel: group.label,
        }))
      ),
    [filteredGroups]
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        open();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    requestAnimationFrame(() => inputRef.current?.focus());
  }, [isOpen]);

  function open() {
    setQuery("");
    setSelectedIndex(0);
    setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
  }

  function openItem(item: CommandItem) {
    onNavigate(item.view);
    close();
  }

  function handleDialogKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedIndex((current) => Math.min(current + 1, Math.max(flatItems.length - 1, 0)));
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((current) => Math.max(current - 1, 0));
      return;
    }

    if (event.key === "Enter" && flatItems[selectedIndex]) {
      event.preventDefault();
      openItem(flatItems[selectedIndex]);
    }
  }

  return (
    <>
      <button
        className="ml-auto flex h-7 w-36 max-w-[44vw] items-center justify-between rounded-md border border-[#252525] bg-[#101010] px-2 text-left text-[12px] text-[#666] transition-colors hover:border-[#333] hover:bg-[#141414] hover:text-[#8A8A8A] sm:w-60"
        onClick={open}
        type="button"
      >
        <span>Search</span>
        <kbd className="hidden rounded-[3px] border border-[#252525] px-1.5 py-0.5 text-[11px] text-[#666] sm:inline">
          Ctrl K
        </kbd>
      </button>

      {isOpen ? (
        <div className="fixed inset-0 z-50 bg-black/35 px-3 py-16 backdrop-blur-[1px]" onMouseDown={close}>
          <div
            aria-modal="true"
            className="mx-auto flex max-h-[min(680px,calc(100vh-8rem))] w-full max-w-[680px] flex-col overflow-hidden rounded-[8px] border border-[#3A3A3A] bg-[#262626] shadow-2xl shadow-black/60"
            onKeyDown={handleDialogKeyDown}
            onMouseDown={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="border-b border-[#3A3A3A] px-4 py-3">
              <input
                className="h-8 w-full bg-transparent text-[16px] text-white outline-none placeholder:text-[#666]"
                placeholder="Type a command or search..."
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSelectedIndex(0);
                }}
              />
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2.5">
              {filteredGroups.length === 0 ? (
                <p className="px-3 py-6 text-sm text-[#8A8A8A]">Nenhum acesso encontrado.</p>
              ) : null}
              {filteredGroups.map((group) => (
                <CommandGroup
                  flatItems={flatItems}
                  group={group}
                  key={group.label}
                  onOpen={openItem}
                  selectedIndex={selectedIndex}
                />
              ))}
            </div>

            <div className="flex min-h-9 items-center justify-between gap-3 border-t border-[#3A3A3A] px-4 py-2 text-[12px] text-[#666]">
              <div className="flex flex-wrap items-center gap-2">
                <CommandKey>
                  <ArrowUp className="size-3" />
                </CommandKey>
                <CommandKey>
                  <ArrowDown className="size-3" />
                </CommandKey>
                <span>navigate</span>
                <CommandKey>
                  <CornerDownLeft className="size-3" />
                </CommandKey>
                <span>open</span>
                <CommandKey>esc</CommandKey>
                <span>close</span>
              </div>
              <span className="hidden sm:inline">Search everything</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function CommandGroup({
  flatItems,
  group,
  onOpen,
  selectedIndex,
}: {
  flatItems: CommandItem[];
  group: SidebarGroup;
  onOpen: (item: CommandItem) => void;
  selectedIndex: number;
}) {
  return (
    <div className="mb-3 last:mb-0">
      <p className="mb-1 px-3 text-[11px] text-[#666]">{group.label}</p>
      <div className="space-y-px">
        {group.items.map((item) => {
          const Icon = item.icon;
          const commandItem = { ...item, groupLabel: group.label };
          const index = flatItems.findIndex(
            (flatItem) => flatItem.groupLabel === group.label && flatItem.label === item.label
          );

          return (
            <button
              className={cn(
                "flex h-8 w-full items-center gap-2.5 rounded-md px-3 text-left text-[13px] font-medium text-[#D0D0D0] transition-colors hover:bg-[#383838] hover:text-white",
                index === selectedIndex && "bg-[#383838] text-white"
              )}
              key={item.label}
              onClick={() => onOpen(commandItem)}
              type="button"
            >
              <Icon className="size-[15px] shrink-0 text-[#767676]" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CommandKey({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-[4px] border border-[#3A3A3A] px-1.5 text-[11px] text-[#777]">
      {children}
    </kbd>
  );
}
