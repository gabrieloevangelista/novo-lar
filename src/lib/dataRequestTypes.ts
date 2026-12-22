/** Pedidos do titular (Art. 18 da LGPD). Compartilhado entre a tela, a API e o painel. */
export const DATA_REQUEST_TYPES = {
  exclusao: "Excluir meus dados",
  revogacao: "Cancelar meu consentimento",
  acesso: "Receber uma cópia dos meus dados",
  correcao: "Corrigir meus dados",
  portabilidade: "Portabilidade dos dados",
} as const;

export const DATA_REQUEST_STATUS = {
  aberto: "Aberto",
  em_andamento: "Em andamento",
  concluido: "Concluído",
  recusado: "Recusado",
} as const;

export type DataRequestType = keyof typeof DATA_REQUEST_TYPES;
export type DataRequestStatus = keyof typeof DATA_REQUEST_STATUS;

/** Prazo de resposta informado na política de privacidade */
export const DATA_REQUEST_DEADLINE_DAYS = 15;

export interface DataRequest {
  id: string;
  protocol: string;
  createdAt: string;
  name: string;
  email: string;
  phone: string;
  type: DataRequestType;
  message: string;
  status: DataRequestStatus;
}
