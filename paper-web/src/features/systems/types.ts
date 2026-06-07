export type SystemFile = {
  content?: string;
  id: string;
  folderId: string | null;
  mimeType: string;
  name: string;
  previewUrl?: string;
  size: number;
};

export type SystemFolder = {
  id: string;
  name: string;
};

export type PaperSystem = {
  files: SystemFile[];
  folders: SystemFolder[];
  icon: string;
  logoUrl: string;
  name: string;
  slug: string;
};
