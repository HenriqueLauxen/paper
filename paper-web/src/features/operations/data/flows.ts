import type { OperationalFlow } from "@/features/operations/types";

export const initialOperationalFlows: OperationalFlow[] = [
  {
    description: "Fluxo principal de triagem, aprovacão e execucão operacional.",
    id: "triagem-operacional",
    tags: ["Operacão", "Aprovacão"],
    title: "Triagem operacional",
  },
  {
    description: "Automacão de entrada, validacão de dados e comunicacão entre areas.",
    id: "validacão-integrada",
    tags: ["Integracão", "Validacão"],
    title: "Validacão integrada",
  },
  {
    description: "Fluxo de notificacão, retorno e encerramento de solicitacoes.",
    id: "encerramento",
    tags: ["Comunicacão", "SLA"],
    title: "Encerramento de demanda",
  },
];

const storageKey = "paper-custom-flows";

export function readStoredOperationalFlows() {
  if (typeof window === "undefined") return [];
  const stored = window.localStorage.getItem(storageKey);
  if (!stored) return [];

  try {
    return JSON.parse(stored) as OperationalFlow[];
  } catch {
    return [];
  }
}

export function addStoredOperationalFlow(flow: OperationalFlow) {
  const flows = readStoredOperationalFlows();
  window.localStorage.setItem(storageKey, JSON.stringify([...flows.filter((item) => item.id !== flow.id), flow]));
  window.dispatchEvent(new Event("paper-flows-updated"));
}
