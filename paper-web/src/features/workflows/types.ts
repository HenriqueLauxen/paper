import type { FlowSnapshot } from "@/features/flows/components/flow-viewer";

export type WorkflowStatus = "archived" | "draft" | "published";

export type WorkflowSnapshot = FlowSnapshot;

export type Workflow = {
  createdAt: string;
  description: string;
  id: string;
  snapshot: WorkflowSnapshot;
  status: WorkflowStatus;
  tags: string[];
  title: string;
  updatedAt: string;
};

export type WorkflowFile = {
  createdAt: string;
  id: string;
  mimeType: string;
  originalName: string;
  sizeBytes: number;
  storagePath: string;
  workflowId: string;
};
