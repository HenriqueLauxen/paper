"use client";

import { CalendarDays, ChevronDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils/cn";

const ITEM_HEIGHT = 40;
const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

type DateParts = { day: number; month: number; year: number };

type DatePickerProps = {
  className?: string;
  disabled?: boolean;
  id?: string;
  maxYear?: number;
  minYear?: number;
  name?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  value?: string;
};

export function DatePicker({
  className,
  disabled = false,
  id,
  maxYear = new Date().getFullYear() + 100,
  minYear = 1940,
  name,
  onChange,
  placeholder = "Selecione dia, mês e ano",
  value,
}: DatePickerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<DateParts>(() => parseDate(value, minYear, maxYear));
  const years = useMemo(
    () => Array.from({ length: Math.max(maxYear - minYear + 1, 1) }, (_, index) => minYear + index),
    [maxYear, minYear]
  );
  const days = useMemo(
    () => Array.from({ length: daysInMonth(draft.month, draft.year) }, (_, index) => index + 1),
    [draft.month, draft.year]
  );

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function confirmDate() {
    onChange(toDateValue(draft));
    setIsOpen(false);
  }

  function togglePicker() {
    if (!isOpen) setDraft(parseDate(value, minYear, maxYear));
    setIsOpen((current) => !current);
  }

  function updateMonth(month: number) {
    setDraft((current) => ({
      ...current,
      day: Math.min(current.day, daysInMonth(month, current.year)),
      month,
    }));
  }

  function updateYear(year: number) {
    setDraft((current) => ({
      ...current,
      day: Math.min(current.day, daysInMonth(current.month, year)),
      year,
    }));
  }

  return (
    <div className={cn("relative", className)} ref={rootRef}>
      <input name={name} type="hidden" value={value ?? ""} />
      <button
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className="flex h-9 w-full items-center gap-2 rounded-md border border-[#303030] bg-[#111111] px-3 text-left text-[12px] text-white outline-none transition-colors hover:border-[#444] focus-visible:border-[#666] focus-visible:ring-1 focus-visible:ring-white/10 disabled:cursor-default disabled:opacity-50"
        disabled={disabled}
        id={id}
        onClick={togglePicker}
        type="button"
      >
        <CalendarDays className="size-3.5 text-[#777]" />
        <span className={cn("min-w-0 flex-1 truncate", !value && "text-[#777]")}>
          {value ? formatDate(value) : placeholder}
        </span>
        <ChevronDown className={cn("size-3.5 text-[#666] transition-transform", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div
          aria-label="Selecionar data"
          aria-modal="false"
          className="absolute left-0 top-[calc(100%+6px)] z-50 w-[min(340px,calc(100vw-3rem))] rounded-lg border border-[#303030] bg-[#161616] p-3 shadow-2xl shadow-black/70"
          role="dialog"
        >
          <div className="mb-2 grid grid-cols-[0.8fr_1.4fr_1fr] gap-1 px-1 text-center text-[10px] font-medium uppercase tracking-[0.12em] text-[#666]">
            <span>Dia</span><span>Mês</span><span>Ano</span>
          </div>
          <div className="relative grid grid-cols-[0.8fr_1.4fr_1fr] gap-1 overflow-hidden rounded-md border border-[#292929] bg-[#101010]">
            <div className="pointer-events-none absolute inset-x-1 top-1/2 z-10 h-10 -translate-y-1/2 rounded-[4px] border border-[#343434] bg-[#242424]/80" />
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-10 bg-gradient-to-b from-[#101010] to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-10 bg-gradient-to-t from-[#101010] to-transparent" />
            <Wheel ariaLabel="Dia" format={(day) => String(day).padStart(2, "0")} onChange={(day) => setDraft((current) => ({ ...current, day }))} options={days} value={draft.day} />
            <Wheel ariaLabel="Mês" format={(month) => MONTHS[month - 1]} onChange={updateMonth} options={MONTHS.map((_, index) => index + 1)} value={draft.month} />
            <Wheel ariaLabel="Ano" onChange={updateYear} options={years} value={draft.year} />
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#777]">{formatDate(toDateValue(draft))}</span>
            <div className="flex gap-1.5">
              <button className="h-7 rounded-md px-2.5 text-[11px] text-[#8A8A8A] transition-colors hover:bg-[#242424] hover:text-white" onClick={() => setIsOpen(false)} type="button">
                Cancelar
              </button>
              <button className="h-7 rounded-md bg-white px-3 text-[11px] font-medium text-black transition-colors hover:bg-[#DADADA]" onClick={confirmDate} type="button">
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Wheel({
  ariaLabel,
  format = String,
  onChange,
  options,
  value,
}: {
  ariaLabel: string;
  format?: (option: number) => string;
  onChange: (option: number) => void;
  options: number[];
  value: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    ref.current?.scrollTo({ top: Math.max(options.indexOf(value), 0) * ITEM_HEIGHT });
  }, [options, value]);

  function handleScroll() {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      const index = Math.min(Math.round((ref.current?.scrollTop ?? 0) / ITEM_HEIGHT), options.length - 1);
      onChange(options[index]);
    }, 80);
  }

  return (
    <div aria-label={ariaLabel} className="date-picker-wheel relative z-10 h-[120px] snap-y snap-mandatory overflow-y-auto overscroll-contain py-10 text-center" onScroll={handleScroll} ref={ref} role="listbox" tabIndex={0}>
      {options.map((option) => (
        <div
          aria-selected={option === value}
          className={cn("flex h-10 snap-center items-center justify-center text-[13px] transition-[color,opacity] duration-150", option === value ? "font-medium text-white opacity-100" : "text-[#777] opacity-55")}
          key={option}
          role="option"
        >
          {format(option)}
        </div>
      ))}
    </div>
  );
}

function parseDate(value: string | undefined, minYear: number, maxYear: number): DateParts {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const today = new Date();
  const year = clamp(match ? Number(match[1]) : today.getFullYear(), minYear, maxYear);
  const month = clamp(match ? Number(match[2]) : today.getMonth() + 1, 1, 12);
  const day = clamp(match ? Number(match[3]) : today.getDate(), 1, daysInMonth(month, year));
  return { day, month, year };
}

function daysInMonth(month: number, year: number) {
  return new Date(year, month, 0).getDate();
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function toDateValue({ day, month, year }: DateParts) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric" }).format(
    new Date(year, month - 1, day)
  );
}
