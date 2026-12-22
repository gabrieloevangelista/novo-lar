import { CAPITAL_SCREENING } from "@/data/capital-options";
import { isPastIsoDate } from "@/lib/dates";
import { isFullName, isValidCpfCnpj } from "@/lib/integrations";
import { composePhone, isValidPhone, splitPhone } from "@/lib/phoneCountries";
import { CAPITAL_ANSWER_PREFIX } from "@/lib/capitalRecommendation";
import type { ClientJourneyRecord, FinancialModality } from "@/types/platform";

export interface FormField {
  nome: string;
  etapa: number;
  pergunta: string;
  explicacao: string;
  tipo: "texto" | "numero" | "opcao" | "sim_nao" | "data";
  opcoes?: Record<string, string>;
  obrigatorio: (j: ClientJourneyRecord) => boolean;
  valor: (j: ClientJourneyRecord) => unknown;
  /** Grava o valor ou devolve o motivo da recusa. */
  gravar: (j: ClientJourneyRecord, v: string) => string | null;
}

const always = () => true;
const never = () => false;
const SIM_NAO = { sim: "Sim", nao: "Não" };

const text = (
  nome: string,
  etapa: number,
  pergunta: string,
  explicacao: string,
  get: (j: ClientJourneyRecord) => string | undefined,
  set: (j: ClientJourneyRecord, v: string) => void,
  obrigatorio: FormField["obrigatorio"] = never,
  check: (v: string) => string | null = () => null
): FormField => ({
  nome,
  etapa,
  pergunta,
  explicacao,
  tipo: "texto",
  obrigatorio,
  valor: get,
  gravar: (j, v) => {
    const clean = v.trim().slice(0, 300);
    const problem = check(clean);
    if (problem) return problem;
    set(j, clean);
    return null;
  },
});

const choice = (
  nome: string,
  etapa: number,
  pergunta: string,
  explicacao: string,
  opcoes: Record<string, string>,
  get: (j: ClientJourneyRecord) => unknown,
  set: (j: ClientJourneyRecord, v: string) => void,
  obrigatorio: FormField["obrigatorio"] = never
): FormField => ({
  nome,
  etapa,
  pergunta,
  explicacao,
  tipo: "opcao",
  opcoes,
  obrigatorio,
  valor: get,
  gravar: (j, v) => {
    if (!(v in opcoes)) return `Escolha uma destas opções: ${Object.keys(opcoes).join(", ")}.`;
    set(j, v);
    return null;
  },
});

const number = (
  nome: string,
  etapa: number,
  pergunta: string,
  explicacao: string,
  min: number,
  max: number,
  get: (j: ClientJourneyRecord) => unknown,
  set: (j: ClientJourneyRecord, v: number) => void,
  obrigatorio: FormField["obrigatorio"] = never
): FormField => ({
  nome,
  etapa,
  pergunta,
  explicacao,
  tipo: "numero",
  obrigatorio,
  valor: get,
  gravar: (j, v) => {
    const n = Number(v.replace(/[^\d.,]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
    if (!v.trim() || !Number.isFinite(n) || n < min || n > max) {
      return `Informe um número entre ${min} e ${max}.`;
    }
    set(j, n);
    return null;
  },
});

const modalityIs = (m: FinancialModality) => (j: ClientJourneyRecord) => j.financial.modality === m;
const owns = (j: ClientJourneyRecord) => j.land.ownershipStatus === "JA_POSSUI";

/** Pergunta Sim/Não específica de uma modalidade financeira (mesmas chaves da tela). */
const modalityAnswer = (key: string, modality: FinancialModality, pergunta: string): FormField =>
  choice(
    key,
    2,
    pergunta,
    "Ajuda a equipe a entender em que ponto você está nesse caminho.",
    { Sim: "Sim", Não: "Não", "Em andamento": "Em andamento" },
    (j) => (j.financial.modality === modality ? j.financial.answers[key] : undefined),
    (j, v) => {
      j.financial.answers[key] = v;
    }
  );

export const FIELDS: FormField[] = [
  text("nome_completo", 1, "Qual é o seu nome completo?", "Nome e sobrenome, como no documento.",
    (j) => j.client.fullName, (j, v) => { j.client.fullName = v; }, always,
    (v) => (isFullName(v) ? null : "Informe nome e sobrenome.")),
  text("cpf_cnpj", 1, "Qual é o seu CPF ou CNPJ?", "Identifica o titular da jornada. É conferido antes de salvar.",
    (j) => j.client.document, (j, v) => { j.client.document = v; }, always,
    (v) => (isValidCpfCnpj(v) ? null : "CPF ou CNPJ inválido.")),
  {
    ...text("whatsapp", 1, "Qual é o seu WhatsApp, com código do país e DDD?",
      "Exemplo: +55 11 91234-5678. É por onde a equipe confirma reuniões.",
      (j) => j.client.whatsapp, () => undefined, always),
    gravar: (j, v) => {
      const { country, national } = splitPhone(v.trim());
      const composed = composePhone(country, national);
      if (!isValidPhone(composed)) return "Telefone inválido. Inclua o DDD (e o código do país, se não for Brasil).";
      j.client.whatsapp = composed;
      return null;
    },
  },
  text("email", 1, "Qual é o seu e-mail?", "Usado para retomar a jornada no site.",
    (j) => j.client.email, (j, v) => { j.client.email = v.toLowerCase(); }, always,
    (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : "E-mail inválido.")),
  text("profissao", 1, "Qual é a sua profissão?", "Ajuda na análise de perfil. Opcional.",
    (j) => j.client.profession, (j, v) => { j.client.profession = v; }),
  text("renda_familiar", 1, "Qual é a renda familiar aproximada?", "Uma faixa já basta. Opcional.",
    (j) => j.client.familyIncome, (j, v) => { j.client.familyIncome = v; }),
  choice("finalidade", 1, "A construção é para morar ou para investir?", "Define o tipo de orientação da equipe.",
    { morar: "Para morar", investir: "Para investir" },
    (j) => j.client.constructionPurpose, (j, v) => { j.client.constructionPurpose = v as "morar" | "investir"; }, always),

  choice("modalidade_financeira", 2, "Como você pretende investir na construção?",
    "Capital próprio: dinheiro que você já tem (mínimo R$ 300 mil). Caixa: financiamento imobiliário. Consórcio: carta de crédito. Home equity: empréstimo com um imóvel em garantia (há risco de perdê-lo se não pagar). Orientação: conversar com um especialista.",
    { CAPITAL_PROPRIO: "Capital próprio", FINANCIAMENTO_CAIXA: "Financiamento Caixa", CONSORCIO: "Consórcio", HOME_EQUITY: "Home equity", ORIENTACAO_FINANCEIRA: "Preciso de orientação" },
    (j) => j.financial.modality,
    (j, v) => {
      if (j.financial.modality !== v) {
        j.financial.answers = Object.fromEntries(
          Object.entries(j.financial.answers).filter(([k]) => k.startsWith(CAPITAL_ANSWER_PREFIX))
        );
      }
      j.financial.modality = v as FinancialModality;
      const guidance = v === "ORIENTACAO_FINANCEIRA";
      j.financial.status = guidance ? "EM_ESTRUTURACAO" : "DECLARADO";
      if (guidance) j.financial.consultantIndicationRequestedAt ??= new Date().toISOString();
    }, always),
  number("valor_capital_proprio", 2, "Qual valor aproximado você tem disponível?", "Mínimo de R$ 300.000.",
    300000, 1_000_000_000, (j) => j.financial.approximateAmount,
    (j, v) => { j.financial.approximateAmount = v; j.financial.answers.valorAproximado = v; },
    modalityIs("CAPITAL_PROPRIO")),
  modalityAnswer("financiamentoAprovado", "FINANCIAMENTO_CAIXA", "Já possui financiamento aprovado?"),
  modalityAnswer("cartaContemplada", "CONSORCIO", "Sua carta de consórcio está contemplada?"),
  modalityAnswer("possuiImovelGarantia", "HOME_EQUITY", "Possui imóvel que poderia dar em garantia?"),
  ...CAPITAL_SCREENING.map((q) =>
    choice(`capitalizacao_${q.key}`, 2, q.label, "Ajuda a indicar as formas de levantar o dinheiro da obra. Opcional.",
      Object.fromEntries(q.options.map((o) => [o.value, o.label])),
      (j) => j.financial.answers[CAPITAL_ANSWER_PREFIX + q.key],
      (j, v) => { j.financial.answers[CAPITAL_ANSWER_PREFIX + q.key] = v; })),

  choice("situacao_terreno", 3, "Você já tem o terreno?", "Se ainda procura, a equipe ajuda a encontrar.",
    { JA_POSSUI: "Já tenho", INTERESSE_CATALOGO: "Tenho interesse no catálogo do site", EM_BUSCA_DE_TERRENO: "Ainda procuro" },
    (j) => j.land.ownershipStatus,
    (j, v) => { j.land.ownershipStatus = v as ClientJourneyRecord["land"]["ownershipStatus"]; }, always),
  text("terreno_cidade", 3, "Em que cidade fica o terreno?", "Cidade do terreno.",
    (j) => j.land.city, (j, v) => { j.land.city = v; }, owns),
  text("terreno_estado", 3, "Em que estado?", "Sigla, como SP.",
    (j) => j.land.state, (j, v) => { j.land.state = v.toUpperCase().slice(0, 2); }, owns),
  text("terreno_rua", 3, "Qual é a rua do terreno?", "Se for em condomínio, pode informar o nome dele no lugar.",
    (j) => j.land.street, (j, v) => { j.land.street = v; }, (j) => owns(j) && !j.land.condominiumName),
  text("terreno_numero", 3, "Qual é o número? Se não tiver, diga 's/n'.", "Número do terreno na rua.",
    (j) => (j.land.noNumber ? "s/n" : j.land.streetNumber),
    (j, v) => { j.land.noNumber = /^s\/?n$/i.test(v); j.land.streetNumber = j.land.noNumber ? "" : v; },
    (j) => owns(j) && !j.land.condominiumName),
  text("terreno_condominio", 3, "O terreno fica em condomínio ou loteamento? Qual?", "Opcional.",
    (j) => j.land.condominiumName, (j, v) => { j.land.condominiumName = v; }),
  number("terreno_area_m2", 3, "Qual é a área do terreno em m²?", "Opcional.", 1, 10_000_000,
    (j) => j.land.totalAreaM2, (j, v) => { j.land.totalAreaM2 = v; }),
  text("regiao_preferida", 3, "Em que cidade ou região você quer o terreno?", "Para a busca de terrenos.",
    (j) => j.land.preferredRegion, (j, v) => { j.land.preferredRegion = v; },
    (j) => j.land.ownershipStatus === "EM_BUSCA_DE_TERRENO"),

  choice("tem_projeto", 4, "Você já tem projeto da casa?",
    "Arquivos do projeto e fotos do terreno são enviados depois pelo site, não pela conversa.", SIM_NAO,
    (j) => (j.projects.hasProject === null ? null : j.projects.hasProject ? "sim" : "nao"),
    (j, v) => { j.projects.hasProject = v === "sim"; }, always),

  choice("forma_entrada", 5, "Como pretende pagar a entrada?", "A entrada é a primeira parte do valor da obra. Nada é cobrado aqui.",
    { pix: "Pix", transferencia: "Transferência", cartao_credito: "Cartão de crédito" },
    (j) => j.downPayment.method,
    (j, v) => { j.downPayment.method = v as ClientJourneyRecord["downPayment"]["method"]; }, always),
  number("percentual_entrada", 5, "Quantos por cento de entrada?", "De 20% a 100% do valor da obra.", 20, 100,
    (j) => j.downPayment.percentage, (j, v) => { j.downPayment.percentage = v; }, always),

  {
    nome: "data_inicio_obra",
    etapa: 6,
    pergunta: "Quando quer começar a obra?",
    explicacao: "Data no formato AAAA-MM-DD, de hoje em diante. Pode ser uma estimativa.",
    tipo: "data",
    obrigatorio: always,
    valor: (j) => j.schedulePlan.desiredStartDate,
    gravar: (j, v) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) return "Use o formato AAAA-MM-DD.";
      if (isPastIsoDate(v)) return "A data precisa ser de hoje em diante.";
      j.schedulePlan.desiredStartDate = v;
      return null;
    },
  },
  choice("prazo_obra", 6, "Em quanto tempo quer concluir a obra?", "Prazo desejado de construção.",
    { "6_meses": "6 meses", "12_meses": "12 meses", "18_meses": "18 meses", "24_meses": "24 meses" },
    (j) => j.schedulePlan.constructionDuration,
    (j, v) => { j.schedulePlan.constructionDuration = v as "12_meses"; }, always),
];
