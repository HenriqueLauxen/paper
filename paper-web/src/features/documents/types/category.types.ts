import type { LucideIcon } from "lucide-react";

export type ApiCollection = {
  description: string;
  folders: string[];
  id: string;
  name: string;
};

export type IntegrationFolder = {
  description: string;
  id: string;
  name: string;
};

export type SectorIconName = "building" | "factory" | "support" | "finance" | "logistics" | "people";

export type SectorCard = {
  description: string;
  icon: SectorIconName;
  id: string;
  name: string;
};

export type SectorFlow = {
  description: string;
  id: string;
  name: string;
};

export type SectorIconOption = {
  icon: LucideIcon;
  label: string;
  value: SectorIconName;
};
