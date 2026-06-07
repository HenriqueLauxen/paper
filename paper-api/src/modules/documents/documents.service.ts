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
        tags: ["ordem", "vertux", "producão"],
        content:
          "Endpoint principal: POST /api/v1/ordem\n\nFluxo: Recebimento > Almoxarifado > Producão\n\nImpacto operacional: sem este envio, ordens ficam retidas e a producão perde rastreabilidade.",
      },
      {
        title: "API Cadastro de Item",
        description: "Contrato de envio e atualizacão de itens do ERP.",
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
          "Solicitante abre requisicão, almoxarifado separa material, responsavel confirma retirada e sistema baixa estoque.",
      },
  ]);
}
