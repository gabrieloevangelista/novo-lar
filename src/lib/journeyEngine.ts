import { isFullName, isValidCpfCnpj } from "@/lib/integrations";
import { isValidPhone } from "@/lib/phoneCountries";
import {
  JOURNEY_STEPS_META,
  type ClientJourneyRecord,
  type StepStatus,
} from "@/types/platform";

export interface ComputedStepState {
  stepNumber: number;
  shortTitle: string;
  title: string;
  status: StepStatus;
  isReallyCompleted: boolean;
  isPendingAttention: boolean;
  lockReason?: string;
  statusSummary: string;
  canNavigate: boolean;
}

export interface JourneyProgressSummary {
  steps: ComputedStepState[];
  completedCount: number;
  totalSteps: number;
  percentComplete: number;
  currentStep: number;
  nextActivity: string;
  pendingSteps: ComputedStepState[];
}

export function isStep1Complete(j: ClientJourneyRecord): boolean {
  return Boolean(
    isFullName(j.client.fullName) &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(j.client.email.trim()) &&
      isValidPhone(j.client.whatsapp) &&
      isValidCpfCnpj(j.client.document || "") &&
      Boolean(j.client.constructionPurpose)
  );
}

export function isStep2Complete(j: ClientJourneyRecord): boolean {
  if (!j.financial.modality) return false;
  if (j.financial.modality === "CAPITAL_PROPRIO") {
    return (
      j.financial.approximateAmount !== null &&
      j.financial.approximateAmount >= 300000
    );
  }
  if (j.financial.modality === "ORIENTACAO_FINANCEIRA") {
    return Boolean(j.financial.consultantIndicationRequestedAt);
  }
  // Respostas da capitalização (prefixo cap_) não substituem as perguntas da modalidade
  return Object.keys(j.financial.answers).some((key) => !key.startsWith("cap_"));
}

export function isStep3Complete(j: ClientJourneyRecord): boolean {
  if (j.land.ownershipStatus === "JA_POSSUI") {
    const hasResidential = Boolean(j.land.condominiumName.trim() && j.land.city.trim());
    const hasAddress = Boolean(
      j.land.city.trim() &&
        j.land.state.trim() &&
        j.land.street.trim() &&
        (j.land.noNumber || j.land.streetNumber.trim())
    );
    return hasResidential || hasAddress;
  }
  if (j.land.ownershipStatus === "INTERESSE_CATALOGO") {
    return true;
  }
  if (j.land.ownershipStatus === "EM_BUSCA_DE_TERRENO") {
    return Boolean(j.land.preferredRegion.trim());
  }
  return false;
}

export function isLandDefined(j: ClientJourneyRecord): boolean {
  return j.land.ownershipStatus === "JA_POSSUI" && isStep3Complete(j);
}

export function isStep4Complete(j: ClientJourneyRecord): boolean {
  if (j.projects.hasProject === true) {
    return j.projects.files.length > 0;
  }
  if (j.projects.hasProject === false) {
    return true;
  }
  return false;
}

export function isStep5Complete(j: ClientJourneyRecord): boolean {
  const pct = j.downPayment.percentage ?? 0;
  return Boolean(j.downPayment.method && pct >= 20 && pct <= 100);
}

export function isStep6Complete(j: ClientJourneyRecord): boolean {
  return Boolean(
    j.schedulePlan.desiredStartDate && j.schedulePlan.constructionDuration
  );
}

export function isStep7Complete(j: ClientJourneyRecord): boolean {
  if (j.land.ownershipStatus === "JA_POSSUI") {
    return j.landMedia.length > 0;
  }
  // Se ainda procura terreno, etapa fica pendente mas não bloqueia o avanço
  return false;
}

export function canAdvancePastStep7(j: ClientJourneyRecord): boolean {
  return j.land.ownershipStatus !== null;
}

export function isStep8Complete(j: ClientJourneyRecord): boolean {
  return j.appointments.some((a) => a.status !== "cancelado");
}

export function isStep9Complete(j: ClientJourneyRecord): boolean {
  return Boolean(j.client.lgpdAccepted && j.submittedAt);
}

export function isStep10Complete(j: ClientJourneyRecord): boolean {
  return Boolean(j.protocol && j.submittedAt);
}

export function isStep11Complete(j: ClientJourneyRecord): boolean {
  return (
    j.technicalEvaluation.propertyEvalStatus === "avaliacao_concluida" &&
    j.technicalEvaluation.constructionEvalStatus === "avaliacao_concluida"
  );
}

export function isStep12Complete(j: ClientJourneyRecord): boolean {
  return j.proposals.some((p) =>
    ["disponivel", "enviada", "aguardando_retorno", "em_negociacao"].includes(p.status)
  );
}

export function isStep13Complete(j: ClientJourneyRecord): boolean {
  return j.contract.status === "contratado";
}

export function computeJourneyProgress(j: ClientJourneyRecord): JourneyProgressSummary {
  const s1 = isStep1Complete(j);
  const s2 = isStep2Complete(j);
  const s3 = isStep3Complete(j);
  const s4 = isStep4Complete(j);
  const s5 = isStep5Complete(j);
  const s6 = isStep6Complete(j);
  const s7Done = isStep7Complete(j);
  const s7Pass = canAdvancePastStep7(j);
  const s8 = isStep8Complete(j);
  const s9 = isStep9Complete(j);
  const s10 = isStep10Complete(j);
  const s11 = isStep11Complete(j);
  const s12 = isStep12Complete(j);
  const s13 = isStep13Complete(j);

  const realCompletionMap: Record<number, boolean> = {
    1: s1,
    2: s2,
    3: s3 && j.land.ownershipStatus === "JA_POSSUI",
    4: s4 && (j.projects.hasProject === true ? j.projects.files.length > 0 : false),
    5: s5,
    6: s6,
    7: s7Done,
    8: s8,
    9: s9,
    10: s10,
    11: s11,
    12: s12,
    13: s13,
  };

  // Unlock rules respecting Section 19 (Financial always before Land, etc.)
  const unlockedMap: Record<number, { unlocked: boolean; reason?: string }> = {
    1: { unlocked: true },
    2: { unlocked: s1, reason: "Conclua seus dados pessoais na Etapa 01." },
    3: { unlocked: s1 && s2, reason: "Defina sua estrutura financeira na Etapa 02 antes do terreno." },
    4: { unlocked: s1 && s2 && s3, reason: "Informe se já possui terreno ou registre sua busca na Etapa 03." },
    5: { unlocked: s1 && s2 && s3 && s4, reason: "Informe a situação dos projetos na Etapa 04." },
    6: { unlocked: s1 && s2 && s3 && s4 && s5, reason: "Defina a forma de pagamento da entrada na Etapa 05." },
    7: { unlocked: s1 && s2 && s3 && s4 && s5 && s6, reason: "Informe a previsão de início na Etapa 06." },
    8: {
      unlocked: s1 && s2 && s3 && s4 && s5 && s6 && s7Pass,
      reason: "Conclua as etapas anteriores para agendar.",
    },
    9: { unlocked: s1 && s2 && s3 && s4 && s5 && s6 && s7Pass && s8, reason: "Realize o agendamento na Etapa 08." },
    10: { unlocked: s9 || s10, reason: "Revise os dados e aceite a LGPD na Etapa 09 para gerar o protocolo." },
    11: { unlocked: s10, reason: "Envie os dados na Etapa 10 para iniciar a avaliação técnica." },
    12: { unlocked: s10 && (s11 || j.proposals.length > 0), reason: "Aguardando conclusão da avaliação técnica pela equipe." },
    13: { unlocked: s10 && (s12 || j.contract.status !== "aguardando_aprovacao"), reason: "Disponível após o envio da proposta comercial." },
  };

  let firstIncompleteUnlocked: number | null = null;
  for (let n = 1; n <= 13; n++) {
    if (unlockedMap[n].unlocked && !realCompletionMap[n]) {
      firstIncompleteUnlocked = n;
      break;
    }
  }

  const steps: ComputedStepState[] = JOURNEY_STEPS_META.map((meta) => {
    const n = meta.number;
    const isRealDone = realCompletionMap[n];
    const unlock = unlockedMap[n];
    let status: StepStatus = "bloqueada";
    let statusSummary = unlock.reason || "Etapa bloqueada";
    let isPendingAttention = false;

    if (!unlock.unlocked) {
      status = "bloqueada";
      statusSummary = unlock.reason || "Complete as etapas anteriores.";
    } else if (n === j.currentStep && !s13) {
      status = "atual";
      statusSummary = "Você está nesta etapa agora.";
    } else if (isRealDone) {
      status = "concluida";
      statusSummary = "Etapa concluída.";
    } else if (n === 3 && s3 && j.land.ownershipStatus !== "JA_POSSUI") {
      status = "aguardando_cliente";
      isPendingAttention = true;
      statusSummary =
        j.land.ownershipStatus === "INTERESSE_CATALOGO"
          ? "Interesse registrado; terreno ainda não adquirido."
          : "Em busca de terreno; etapa pendente de definição.";
    } else if (n === 4 && s4 && j.projects.hasProject === false) {
      status = "aguardando_cliente";
      isPendingAttention = true;
      statusSummary = "Sem projetos enviados; avaliação técnica depende dos documentos.";
    } else if (n === 7 && !s7Done && j.land.ownershipStatus !== "JA_POSSUI" && s6) {
      status = "aguardando_cliente";
      isPendingAttention = true;
      statusSummary = "Pendente até a escolha do terreno.";
    } else if (n === 11 && s10 && !s11) {
      status =
        j.technicalEvaluation.constructionEvalStatus === "necessita_informacoes_adicionais" ||
        j.technicalEvaluation.propertyEvalStatus === "necessita_informacoes_adicionais"
          ? "aguardando_cliente"
          : "em_analise";
      isPendingAttention = status === "aguardando_cliente";
      statusSummary =
        status === "aguardando_cliente"
          ? "A equipe solicitou informações adicionais."
          : "Equipe técnica avaliando imóvel e construção.";
    } else if (n === 12 && s10 && !s12) {
      status = "em_analise";
      statusSummary = "Proposta comercial em elaboração pela equipe.";
    } else if (n === 13 && s12 && !s13) {
      status =
        j.contract.status === "aguardando_assinatura"
          ? "aguardando_cliente"
          : "em_analise";
      isPendingAttention = status === "aguardando_cliente";
      statusSummary =
        status === "aguardando_cliente"
          ? "Contrato pronto aguardando assinatura."
          : "Processo de contratação em andamento.";
    } else if (n === firstIncompleteUnlocked || n === j.currentStep + 1) {
      status = "proxima";
      statusSummary = "Próximo passo disponível.";
    } else {
      status = "proxima";
      statusSummary = "Disponível para preenchimento.";
    }

    const hasChosenProposal = j.proposals.some((p) => p.selectedByClient);

    // Se o cliente já escolheu a proposta na Etapa 12, a jornada é concluída
    if (n === 12 && hasChosenProposal) {
      status = "concluida";
      statusSummary = "Proposta escolhida! Aguarde o contato do parceiro.";
    }

    return {
      stepNumber: n,
      shortTitle: meta.shortTitle,
      title: meta.title,
      status,
      isReallyCompleted: n === 12 ? hasChosenProposal : isRealDone,
      isPendingAttention,
      lockReason: unlock.unlocked ? undefined : unlock.reason,
      statusSummary,
      canNavigate: unlock.unlocked,
    };
  });

  const hasChosenProposal = j.proposals.some((p) => p.selectedByClient);
  const completedCount = hasChosenProposal
    ? 12
    : steps.filter((s) => s.isReallyCompleted).length;
  const percentComplete = hasChosenProposal ? 100 : Math.round((completedCount / 12) * 100);
  const pendingSteps = steps.filter((s) => !s.isReallyCompleted);

  const nextStepObj =
    steps.find((s) => s.status === "atual") ||
    steps.find((s) => s.status === "proxima") ||
    steps.find((s) => s.status === "aguardando_cliente") ||
    steps.find((s) => s.status === "em_analise");

  const nextActivity = hasChosenProposal
    ? "Proposta escolhida! Aguarde o contato da nossa equipe."
    : nextStepObj
      ? `Etapa ${String(nextStepObj.stepNumber).padStart(2, "0")}: ${nextStepObj.title}`
      : "Avançar na jornada";

  return {
    steps,
    completedCount,
    totalSteps: 12,
    percentComplete,
    currentStep: Math.min(12, j.currentStep),
    nextActivity,
    pendingSteps,
  };
}

export function generateProtocol(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `LAR-${y}${m}${d}-${rand}`;
}

export function createEmptyJourney(): ClientJourneyRecord {
  const now = new Date().toISOString();
  return {
    id: `jrn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    protocol: null,
    currentStep: 1,
    createdAt: now,
    updatedAt: now,
    submittedAt: null,
    client: {
      fullName: "",
      email: "",
      whatsapp: "",
      document: "",
      constructionPurpose: "",
      lgpdAccepted: false,
      lgpdAcceptedAt: null,
    },
    financial: {
      modality: null,
      status: "DECLARADO",
      answers: {},
      approximateAmount: null,
      requestedConsultantIds: [],
      consultantIndicationRequestedAt: null,
    },
    land: {
      ownershipStatus: null,
      cep: "",
      street: "",
      streetNumber: "",
      noNumber: false,
      complement: "",
      neighborhood: "",
      city: "",
      state: "SP",
      condominiumName: "",
      landStandard: "",
      block: "",
      lotNumber: "",
      totalAreaM2: null,
      preferredRegion: "",
      maxBudget: null,
      minAreaM2: null,
      preferredDevelopmentType: "",
      gatedPreference: "",
      purchaseTimeline: "",
      searchNotes: "",
      viewedDevelopmentIds: [],
      favoriteLotIds: [],
      favoriteDevelopmentIds: [],
    },
    projects: {
      hasProject: null,
      files: [],
      requestedTechnicalPartnerIds: [],
    },
    downPayment: {
      method: null,
      approximateAmount: null,
    },
    schedulePlan: {
      desiredStartDate: "",
      constructionDuration: "",
      isEstimated: false,
      acceptsAnticipation: false,
      hasFlexibility: true,
      notes: "",
    },
    landMedia: [],
    appointments: [],
    technicalEvaluation: {
      propertyEvalStatus: "aguardando_terreno",
      constructionEvalStatus: "aguardando_projetos",
      propertyNotes: "",
      constructionNotes: "",
      evaluatedBy: "",
      updatedAt: null,
    },
    proposals: [],
    contract: {
      status: "aguardando_aprovacao",
      signedAt: null,
      notes: "",
      updatedAt: null,
    },
    activityLogs: [
      {
        id: `log-${Date.now()}`,
        actorType: "sistema",
        actorName: "Plataforma",
        action: "Jornada iniciada",
        createdAt: now,
      },
    ],
  };
}
