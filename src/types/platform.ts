export type StepStatus =
  | "concluida"
  | "atual"
  | "proxima"
  | "bloqueada"
  | "em_analise"
  | "aguardando_cliente";

export type FinancialModality =
  | "CAPITAL_PROPRIO"
  | "FINANCIAMENTO_CAIXA"
  | "CONSORCIO"
  | "HOME_EQUITY"
  | "ORIENTACAO_FINANCEIRA";

export type FinancialStatus =
  | "DECLARADO"
  | "EM_ESTRUTURACAO"
  | "EM_ANALISE"
  | "VALIDADO";

export type LandOwnershipStatus =
  | "JA_POSSUI"
  | "INTERESSE_CATALOGO"
  | "EM_BUSCA_DE_TERRENO";

export type DevelopmentType =
  | "condominio_fechado"
  | "loteamento_aberto"
  | "loteamento_fechado"
  | "residencial_alto_padrao"
  | "loteamento_lazer"
  | "casas_de_campo";

export type CommercialStatus =
  | "lancamento"
  | "em_breve"
  | "em_comercializacao"
  | "em_obras"
  | "revenda"
  | "sob_consulta";

export type LotAvailability =
  | "disponivel"
  | "reservado"
  | "vendido"
  | "indisponivel";

export type InterestType =
  | "mais_informacoes"
  | "agendar_visita"
  | "falar_consultor";

export type InterestPipelineStatus =
  | "novo_interesse"
  | "aguardando_contato"
  | "contato_realizado"
  | "visita_agendada"
  | "em_negociacao"
  | "lote_reservado"
  | "compra_concluida"
  | "nao_convertido";

export type ProjectCategory =
  | "arquitetonico"
  | "estrutural"
  | "hidraulico"
  | "eletrico"
  | "interiores"
  | "outros";

export type DownPaymentMethod =
  | "pix"
  | "transferencia"
  | "cartao_credito";

export type LandMediaCategory =
  | "frontal"
  | "panoramica"
  | "laterais"
  | "acesso"
  | "rua_entorno"
  | "desniveis"
  | "obstaculos"
  | "video";

export type AppointmentType =
  | "reuniao_online"
  | "visita_tecnica"
  | "visita_empreendimento";

export type TechnicalEvalStatus =
  | "aguardando_terreno"
  | "aguardando_projetos"
  | "aguardando_documentacao"
  | "em_analise_tecnica"
  | "necessita_informacoes_adicionais"
  | "avaliacao_concluida";

export type ProposalStatus =
  | "em_elaboracao"
  | "disponivel"
  | "enviada"
  | "aguardando_retorno"
  | "em_negociacao";

export type ContractStatus =
  | "aguardando_aprovacao"
  | "em_negociacao"
  | "contrato_em_elaboracao"
  | "contrato_enviado"
  | "aguardando_assinatura"
  | "contratado"
  | "nao_contratado";

export interface Region {
  id: string;
  slug: string;
  name: string;
  description: string;
  cities: string[];
  isPriority: boolean;
  displayOrder: number;
  active: boolean;
}

export interface RealEstatePartner {
  id: string;
  name: string;
  company: string;
  partnerType:
    | "corretor"
    | "imobiliaria"
    | "loteadora"
    | "incorporadora"
    | "consultor_comercial";
  logoOrPhotoUrl?: string;
  phone: string;
  whatsapp: string;
  email: string;
  linkedDevelopmentIds: string[];
  servedRegions: string[];
  active: boolean;
}

export interface FinancialConsultant {
  id: string;
  name: string;
  company: string;
  specialty: string;
  bio: string;
  photoUrl?: string;
  whatsapp: string;
  contactLink?: string;
  active: boolean;
}

export interface TechnicalPartner {
  id: string;
  name: string;
  specialty:
    | "Arquiteto"
    | "Engenheiro Estrutural"
    | "Projetista Hidráulico"
    | "Projetista Elétrico"
    | "Designer de Interiores"
    | "Construtor / Construtora";
  presentation: string;
  portfolioUrl?: string;
  photoOrLogoUrl?: string;
  whatsapp: string;
  contactLink?: string;
  active: boolean;
}

export interface Lot {
  id: string;
  developmentId: string;
  block: string;
  lotNumber: string;
  areaM2: number;
  frontM?: number;
  depthM?: number;
  topography: string;
  internalLocation: string;
  price: number | null;
  downPayment: number | null;
  installmentSummary: string;
  condoFee: number | null;
  iptuAnnual: number | null;
  availability: LotAvailability;
  lastUpdatedAt: string;
}

export interface Development {
  id: string;
  slug: string;
  name: string;
  description: string;
  regionId: string;
  city: string;
  state: string;
  address: string;
  latitude?: number;
  longitude?: number;
  distanceFromSpKm: number | null;
  highwayAccess: string[];
  developerName: string;
  partnerId?: string;
  commercialContactName: string;
  commercialPhone: string;
  commercialWhatsapp: string;
  website?: string;
  developmentType: DevelopmentType;
  landStandard?: "padrao" | "medio" | "alto" | "altissimo" | "ultra_luxo";
  commercialStatus: CommercialStatus;
  priceConfirmed: boolean;
  startingPrice: number | null;
  minLotAreaM2: number | null;
  maxLotAreaM2: number | null;
  paymentConditions: string[];
  paymentSummary: string;
  infrastructure: string[];
  referencePoints: string[];
  documentationReference: string;
  institutionalPresentationUrl?: string;
  masterplanUrl?: string;
  coverImageUrl?: string;
  galleryImages: string[];
  videoUrls: string[];
  isFeaturedLaunch: boolean;
  isNew?: boolean;
  googleRating?: number | null;
  googleReviewsCount?: number | null;
  googleMapsUrl?: string;
  isActive: boolean;
  lastCommercialUpdate: string;
}

export interface UploadedFileRecord {
  id: string;
  category: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  dataUrl?: string;
  storagePath?: string;
  uploadedAt: string;
}

export interface PurchaseInterest {
  id: string;
  journeyId: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  developmentId: string;
  developmentName: string;
  lotId?: string;
  lotLabel?: string;
  announcedPrice: number | null;
  interestType: InterestType;
  partnerId?: string;
  partnerName?: string;
  status: InterestPipelineStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentRecord {
  id: string;
  appointmentType: AppointmentType;
  desiredDate: string;
  desiredTime: string;
  notes: string;
  status: "aguardando_confirmacao" | "confirmado" | "realizado" | "cancelado";
  createdAt: string;
}

export interface ProposalRecord {
  id: string;
  version: number;
  partnerName?: string;
  executionTimeframe?: string;
  status: ProposalStatus;
  amount: number | null;
  responsible: string;
  notes: string;
  pdfFileName?: string;
  pdfDataUrl?: string;
  proposalDate: string;
  selectedByClient?: boolean;
  selectedAt?: string | null;
  declineReason?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorType: "cliente" | "admin" | "sistema";
  actorName: string;
  action: string;
  details?: string;
  createdAt: string;
}

export interface ClientJourneyRecord {
  id: string;
  protocol: string | null;
  currentStep: number;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;

  // Etapa 01
  client: {
    fullName: string;
    email: string;
    whatsapp: string;
    document?: string;
    profession?: string;
    familyIncome?: string;
    constructionPurpose?: "morar" | "investir" | "";
    lgpdAccepted: boolean;
    lgpdAcceptedAt: string | null;
  };

  // Etapa 02
  financial: {
    modality: FinancialModality | null;
    status: FinancialStatus;
    answers: Record<string, string | boolean | number>;
    approximateAmount: number | null;
    requestedConsultantIds: string[];
    consultantIndicationRequestedAt: string | null;
  };

  // Etapa 03
  land: {
    ownershipStatus: LandOwnershipStatus | null;
    cep: string;
    street: string;
    streetNumber: string;
    noNumber: boolean;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
    condominiumName: string;
    landStandard?: "padrao" | "medio" | "alto" | "altissimo" | "ultra_luxo" | "";
    block: string;
    lotNumber: string;
    totalAreaM2: number | null;
    // Preferências se ainda não encontrou
    preferredRegion: string;
    maxBudget: number | null;
    minAreaM2: number | null;
    preferredDevelopmentType: string;
    gatedPreference: "condominio_fechado" | "loteamento_aberto" | "indiferente" | "";
    purchaseTimeline: string;
    searchNotes: string;
    viewedDevelopmentIds: string[];
    favoriteLotIds: string[];
    favoriteDevelopmentIds: string[];
  };

  // Etapa 04
  projects: {
    hasProject: boolean | null;
    files: UploadedFileRecord[];
    requestedTechnicalPartnerIds: string[];
  };

  // Etapa 05
  downPayment: {
    method: DownPaymentMethod | null;
    percentage?: number | null;
    approximateAmount: number | null;
  };

  // Etapa 06
  schedulePlan: {
    desiredStartDate: string;
    constructionDuration?: "6_meses" | "12_meses" | "18_meses" | "24_meses" | "";
    isEstimated: boolean;
    acceptsAnticipation: boolean;
    hasFlexibility: boolean;
    notes: string;
  };

  // Etapa 07
  landMedia: UploadedFileRecord[];

  // Etapa 08
  appointments: AppointmentRecord[];

  // Etapa 11 (Admin Avaliação Técnica — separada em imóvel vs construção)
  technicalEvaluation: {
    propertyEvalStatus: TechnicalEvalStatus;
    constructionEvalStatus: TechnicalEvalStatus;
    propertyNotes: string;
    constructionNotes: string;
    evaluatedBy: string;
    updatedAt: string | null;
  };

  // Etapa 12 (Admin Proposta Comercial)
  proposals: ProposalRecord[];

  // Etapa 13 (Admin Contratação)
  contract: {
    status: ContractStatus;
    signedAt: string | null;
    notes: string;
    updatedAt: string | null;
  };

  activityLogs: ActivityLog[];
}

export interface JourneyStepMeta {
  number: number;
  shortTitle: string;
  title: string;
  phase: "inicio" | "financeiro" | "terreno" | "projetos" | "planejamento" | "comercial";
  branchHint?: string;
}

export const JOURNEY_STEPS_META: JourneyStepMeta[] = [
  { number: 1, shortTitle: "Seus Dados", title: "Identificação do Cliente", phase: "inicio" },
  { number: 2, shortTitle: "Estrutura Financeira", title: "Estrutura Financeira", phase: "financeiro", branchHint: "Capital, Caixa, Consórcio, Home Equity ou Consultoria" },
  { number: 3, shortTitle: "Seu Terreno", title: "Definição do Terreno", phase: "terreno", branchHint: "Já tenho terreno ou Catálogo de Loteamentos" },
  { number: 4, shortTitle: "Projetos", title: "Projetos da Construção", phase: "projetos", branchHint: "Upload de projetos ou Parceiros técnicos" },
  { number: 5, shortTitle: "Entrada", title: "Pagamento da Entrada", phase: "planejamento" },
  { number: 6, shortTitle: "Previsão de Início", title: "Previsão de Início da Construção", phase: "planejamento" },
  { number: 7, shortTitle: "Fotos do Terreno", title: "Fotos e Vídeos do Terreno", phase: "planejamento" },
  { number: 8, shortTitle: "Agendamento", title: "Agendamento de Conversa ou Visita", phase: "planejamento" },
  { number: 9, shortTitle: "Revisão", title: "Revisão das Informações e LGPD", phase: "planejamento" },
  { number: 10, shortTitle: "Envio dos Dados", title: "Protocolo e Envio dos Dados", phase: "comercial" },
  { number: 11, shortTitle: "Avaliação Técnica", title: "Avaliação Técnica", phase: "comercial" },
  { number: 12, shortTitle: "Propostas", title: "Propostas e Conclusão", phase: "comercial" },
];
