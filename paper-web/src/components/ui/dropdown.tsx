"use client";

import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { Select } from "radix-ui";

import { cn } from "@/lib/utils/cn";

export type DropdownOption = {
  disabled?: boolean;
  label: string;
  value: string;
};

export function Dropdown({
  className,
  disabled,
  name,
  onValueChange,
  options,
  placeholder = "Selecione uma opção",
  value,
}: {
  className?: string;
  disabled?: boolean;
  name?: string;
  onValueChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  value?: string;
}) {
  return (
    <Select.Root disabled={disabled} name={name} onValueChange={onValueChange} value={value}>
      <Select.Trigger
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-md border border-[#2D2D2D] bg-[#101010] px-3 text-left text-[13px] text-white outline-none transition-colors hover:border-[#444] focus:border-[#666] focus:ring-1 focus:ring-white/10 disabled:cursor-default disabled:opacity-40 data-[placeholder]:text-[#666]",
          className
        )}
      >
        <Select.Value placeholder={placeholder} />
        <Select.Icon asChild>
          <ChevronDown className="size-3.5 shrink-0 text-[#666]" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          className="z-[300] max-h-[min(320px,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border border-[#353535] bg-[#181818] p-1 shadow-2xl shadow-black/70"
          position="popper"
          sideOffset={5}
        >
          <Select.ScrollUpButton className="flex h-6 items-center justify-center text-[#777]">
            <ChevronUp className="size-3.5" />
          </Select.ScrollUpButton>
          <Select.Viewport className="date-picker-wheel max-h-[300px] overflow-y-auto">
            {options.map((option) => (
              <Select.Item
                className="relative flex h-8 cursor-pointer select-none items-center rounded-[4px] py-1.5 pl-3 pr-8 text-[12px] text-[#B7B7B7] outline-none transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-35 data-[highlighted]:bg-[#292929] data-[highlighted]:text-white data-[state=checked]:text-white"
                disabled={option.disabled}
                key={option.value}
                value={option.value}
              >
                <Select.ItemText>{option.label}</Select.ItemText>
                <Select.ItemIndicator className="absolute right-2.5 inline-flex items-center text-white">
                  <Check className="size-3.5" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton className="flex h-6 items-center justify-center text-[#777]">
            <ChevronDown className="size-3.5" />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
