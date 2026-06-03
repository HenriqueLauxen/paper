import type { OperationalFlow } from "@/features/operations/types";

export const initialOperationalFlows: OperationalFlow[] = [
  {
    description: "Fluxo principal de triagem, aprovacao e execucao operacional.",
    id: "triagem-operacional",
    tags: ["Operacao", "Aprovacao"],
    title: "Triagem operacional",
  },
  {
    description: "Automacao de entrada, validacao de dados e comunicacao entre areas.",
    id: "validacao-integrada",
    tags: ["Integracao", "Validacao"],
    title: "Validacao integrada",
  },
  {
    description: "Fluxo de notificacao, retorno e encerramento de solicitacoes.",
    id: "encerramento",
    tags: ["Comunicacao", "SLA"],
    title: "Encerramento de demanda",
  },
];
