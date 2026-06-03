import {
  countDocuments,
  findDocumentById,
  findDocuments,
  insertDocument,
  insertSeedDocuments,
  removeDocument,
  saveDocument,
} from "./documents.repository";
import type { DocumentInput } from "./documents.types";

export async function listDocuments(category?: string, search?: string) {
  return findDocuments(category, search);
}

export async function getDocument(id: string) {
  return findDocumentById(id);
}

export async function createDocument(input: DocumentInput) {
  return insertDocument(input);
}

export async function updateDocument(id: string, input: DocumentInput) {
  return saveDocument(id, input);
}

export async function deleteDocument(id: string) {
  return removeDocument(id);
}

export async function seedDocuments() {
  const count = await countDocuments();

  if (count > 0) return;

  await insertSeedDocuments([
      {
        title: "API Ordem Vertux",
        description: "API responsavel por enviar ordens ao Vertux.",
        category: "API",
        author: "Henrique",
        tags: ["ordem", "vertux", "producao"],
        content:
          "Endpoint principal: POST /api/v1/ordem\n\nFluxo: Recebimento > Almoxarifado > Producao\n\nImpacto operacional: sem este envio, ordens ficam retidas e a producao perde rastreabilidade.",
      },
      {
        title: "API Cadastro de Item",
        description: "Contrato de envio e atualizacao de itens do ERP.",
        category: "API",
        author: "Marina",
        tags: ["item", "erp", "cadastro"],
        content:
          "Endpoint: PUT /api/v1/itens/:codigo\n\nValidar unidade, familia e NCM antes do envio.",
      },
      {
        title: "Processo do Almoxarifado",
        description: "Fluxo operacional de retirada e baixa de materiais.",
        category: "Processo",
        author: "Marina",
        tags: ["estoque", "retirada", "bpm"],
        content:
          "Solicitante abre requisicao, almoxarifado separa material, responsavel confirma retirada e sistema baixa estoque.",
      },
      {
        title: "Runbook: falha no envio de pedidos",
        description: "Diagnostico e acao corretiva para fila parada.",
        category: "Runbook",
        author: "Rafael",
        tags: ["incidente", "fila", "pedidos"],
        content:
          "Sintoma: fila sem consumo por mais de 10 minutos.\n\nDiagnostico: consultar logs do worker e status da integracao.\n\nAcao corretiva: reprocessar fila apos validar duplicidade no destino.",
      },
  ]);
}
