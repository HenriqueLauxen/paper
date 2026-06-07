export type IntegrationItem =
  | { content: string; id: string; name: string; type: "text" }
  | { description: string; id: string; name: string; type: "workflow" }
  | { id: string; mimeType: string; name: string; previewUrl?: string; size: number; type: "upload" };

export type IntegrationFolder = {
  id: string;
  items: IntegrationItem[];
  name: string;
};

export type PaperIntegration = {
  folders: IntegrationFolder[];
  icon: string;
  id: string;
  name: string;
};
