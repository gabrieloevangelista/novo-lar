/**
 * Opções de capitalização da obra (etapa "Como capitalizar a sua obra").
 *
 * Este arquivo é a fonte única de textos e números. Editar aqui não exige mexer na interface.
 *
 * ATENÇÃO: os números são valores de REFERÊNCIA levantados em dezembro de 2026, em sua maioria
 * de fontes comerciais (blogs e correspondentes). Revise periodicamente e atualize
 * CAPITAL_REFERENCE_REVIEWED_AT sempre que revisar. Os links "Saber mais" apontam para os sites
 * oficiais das instituições e também precisam de revisão.
 */

/** Data da última revisão dos números (AAAA-MM-DD). Aparece na tela e no admin. */
export const CAPITAL_REFERENCE_REVIEWED_AT = "2026-12-22";

export const CAPITAL_REFERENCE_NOTE =
  "Valores de referência, confirme na instituição.";

export const CAPITAL_TOP_NOTICE =
  "Estas informações são um guia, não uma oferta de crédito nem consultoria financeira. Taxas, prazos e regras mudam. Confirme as condições com a instituição antes de contratar.";

/**
 * PENDENTE DE CONFIRMAÇÃO DO DONO: esta frase só pode ficar se for verdadeira para o modelo de
 * comissão fechado com o parceiro de consórcio. Se o cliente pagar algo à parte, trocar pelo valor
 * e pela regra exatos antes de publicar.
 */
export const CAPITAL_COMMISSION_NOTICE =
  "O novo-lar pode receber comissão de parceiros quando você contrata crédito por indicação. Isso não aumenta o que você paga.";
export const CAPITAL_COMMISSION_NOTICE_NEEDS_OWNER_CONFIRMATION = true;

export const CAPITAL_PRIVACY_NOTE =
  "Suas respostas ficam salvas na sua ficha da jornada para a equipe orientar você. Não pedimos CPF, renda exata nem documentos nesta tela.";

export type CapitalOptionId =
  | "financiamento-construcao"
  | "pro-cotista"
  | "minha-casa-minha-vida"
  | "fgts-entrada"
  | "consorcio"
  | "carta-contemplada"
  | "home-equity"
  | "cooperativas"
  | "bancos-privados"
  | "reforma-casa-brasil"
  | "permuta"
  | "consignado-fgts";

export type CapitalSpeed = "Rápido" | "Médio" | "Lento" | "Depende";

export interface CapitalOption {
  id: CapitalOptionId;
  title: string;
  /** Selo fixo do cartão (diferente do selo "Combina com o seu perfil", que é calculado). */
  badge?: string;
  summary: string;
  pros: string[];
  cons: string[];
  whoFor: string;
  /** Referência de custo e prazo. */
  reference: string;
  /** O que costuma ser exigido. */
  requirements: string;
  /** Aviso em destaque dentro do cartão. */
  warning?: string;
  learnMoreUrl: string;
  /** Campos do comparador. */
  compare: {
    speed: CapitalSpeed;
    cost: string;
    risk: string;
    asset: string;
  };
}

export const CAPITAL_OPTIONS: CapitalOption[] = [
  {
    id: "financiamento-construcao",
    title: "Financiamento de construção (Caixa, SFH)",
    summary:
      "Crédito para construir em terreno próprio, liberado por etapas conforme a medição da obra.",
    pros: [
      "Prazo de até 35 anos.",
      "Juros menores que crédito pessoal.",
      "O FGTS pode compor o valor.",
      "O dinheiro sai conforme a obra anda, o que ajuda a controlar o gasto.",
    ],
    cons: [
      "Burocracia grande: matrícula, projeto aprovado, alvará, orçamento e responsável técnico.",
      "Juros em torno de TR + 11,2% a 12% ao ano em fontes comerciais.",
      "Exige renda comprovada.",
      "Passa por análise de crédito, análise de engenharia e vistorias.",
    ],
    whoFor: "Quem tem terreno e quer construir com prazo longo.",
    reference: "Em torno de até 80% do custo da obra, em até 35 anos.",
    requirements:
      "Terreno com matrícula, projeto aprovado na prefeitura e planilha orçamentária assinada por engenheiro ou arquiteto (planilha PCI). O escritório de engenharia parceiro do novo-lar ajuda na etapa mais travada.",
    learnMoreUrl: "https://www.caixa.gov.br/voce/habitacao/",
    compare: {
      speed: "Lento",
      cost: "TR + 11,2% a 12% ao ano (fontes comerciais)",
      risk: "Médio: o imóvel fica em garantia",
      asset: "Terreno com matrícula",
    },
  },
  {
    id: "pro-cotista",
    title: "Pró-Cotista (FGTS)",
    summary: "Financiamento com taxa reduzida para quem tem saldo de FGTS.",
    pros: ["Taxa citada de cerca de 8,66% ao ano + TR, menor que as linhas comuns."],
    cons: [
      "Só para quem tem FGTS.",
      "Teto do imóvel e percentual financiado divergem entre as fontes (R$ 500 mil ou R$ 1 milhão; 80% na tabela SAC).",
      "Depende de aprovação da Caixa.",
    ],
    whoFor: "Trabalhador com saldo de FGTS que quer a taxa mais baixa.",
    reference: "A partir de cerca de 8,66% ao ano + TR (referência).",
    requirements:
      "Conta ativa no FGTS e os mesmos documentos do financiamento de construção.",
    learnMoreUrl: "https://www.caixa.gov.br/voce/habitacao/",
    compare: {
      speed: "Lento",
      cost: "Cerca de 8,66% ao ano + TR (referência)",
      risk: "Médio: o imóvel fica em garantia",
      asset: "Saldo de FGTS e terreno",
    },
  },
  {
    id: "minha-casa-minha-vida",
    title: "Minha Casa Minha Vida",
    summary:
      "Programa do governo com juros reduzidos e, nas faixas de menor renda, subsídio.",
    pros: [
      "Juros bem menores, de 4% a 10% ao ano conforme a faixa, segundo fontes.",
      "Subsídio na faixa 1.",
      "Parcelas menores.",
    ],
    cons: [
      "Limites de renda e de valor do imóvel (tetos de R$ 210 a 275 mil nas faixas 1 e 2 e R$ 400 mil na faixa 3, desde abril de 2026).",
      "As fontes divergem na renda da faixa 1.",
      "A regra para construção em terreno próprio não foi confirmada.",
    ],
    whoFor: "Famílias dentro das faixas de renda.",
    reference: "De 4% a 10% ao ano conforme a faixa (referência).",
    requirements: "Enquadramento na faixa de renda e no teto do imóvel, avaliados pela Caixa.",
    warning: "Confirme se a construção em terreno próprio entra no seu caso.",
    learnMoreUrl: "https://www.gov.br/cidades/pt-br",
    compare: {
      speed: "Lento",
      cost: "De 4% a 10% ao ano (referência)",
      risk: "Baixo a médio",
      asset: "Enquadrar na faixa de renda",
    },
  },
  {
    id: "fgts-entrada",
    title: "FGTS como entrada",
    summary: "Usar o saldo do FGTS na entrada de um financiamento para construir.",
    pros: ["Dinheiro que o trabalhador já tem e que reduz o valor financiado."],
    cons: [
      "Exige 3 anos de contribuição e não ter outro imóvel residencial.",
      "Teto de avaliação de R$ 2,25 milhões.",
      "Não serve para comprar material de construção direto.",
      "Um novo saque pode ter carência.",
    ],
    whoFor: "Quem tem FGTS e vai financiar.",
    reference: "Reduz o valor financiado. O limite depende do seu saldo.",
    requirements: "Extrato do FGTS e habilitação na Caixa.",
    learnMoreUrl: "https://www.fgts.gov.br/",
    compare: {
      speed: "Médio",
      cost: "Sem juros próprios, usa o seu saldo",
      risk: "Baixo",
      asset: "Saldo de FGTS, sem outro imóvel",
    },
  },
  {
    id: "consorcio",
    title: "Consórcio",
    summary:
      "Grupo de pessoas que se juntam para formar crédito. A cada mês alguns são contemplados, por sorteio ou lance.",
    pros: [
      "Sem juros.",
      "Em geral o menor custo total.",
      "Parcelas que cabem no orçamento.",
      "A carta pode ser usada para construir.",
    ],
    cons: [
      "A contemplação é incerta, então não serve para quem tem pressa.",
      "Taxa de administração de 12% a 20%.",
      "Correção da carta e das parcelas pelo INCC.",
      "Lance embutido reduz o valor liberado.",
    ],
    whoFor: "Quem pode esperar e quer pagar menos.",
    reference: "Taxa de administração de 12% a 20% mais correção pelo INCC (referência).",
    requirements:
      "Administradora autorizada pelo Banco Central. Confira se ela está autorizada no site do Banco Central.",
    learnMoreUrl: "https://www.bcb.gov.br/",
    compare: {
      speed: "Lento",
      cost: "Taxa de administração de 12% a 20% + INCC",
      risk: "Baixo",
      asset: "Nenhum",
    },
  },
  {
    id: "carta-contemplada",
    title: "Comprar carta contemplada",
    badge: "Mais rápido",
    summary:
      "Comprar de outra pessoa uma carta de consórcio que já foi contemplada e receber o crédito na hora, sem esperar o sorteio.",
    pros: [
      "É a opção mais rápida do consórcio.",
      "Sem juros.",
      "O crédito pode ser usado para construir.",
      "O cliente escolhe o valor da carta.",
    ],
    cons: [
      "Paga um ágio ao vendedor, estimado em cerca de 30% sobre o que já foi pago (uma fonte, valor variável).",
      "Exige dinheiro para o ágio e para a entrada.",
      "Continua pagando as parcelas que faltam.",
      "Risco de golpe com carta que não existe ou não pode ser transferida.",
      "A administradora precisa aprovar a transferência.",
      "Correção anual pelo INCC.",
    ],
    whoFor: "Quem precisa do crédito agora e tem dinheiro para o ágio.",
    reference:
      "Ágio estimado em cerca de 30% sobre o que já foi pago (uma fonte, valor variável) mais as parcelas que faltam.",
    requirements:
      "Aprovação da administradora na transferência da carta, dinheiro para o ágio e para a entrada.",
    warning:
      "Confirme com a administradora se a carta existe, se pode ser transferida e quanto falta pagar. Compare o custo total com um financiamento. Veja se a administradora está autorizada no Banco Central.",
    learnMoreUrl: "https://www.bcb.gov.br/",
    compare: {
      speed: "Rápido",
      cost: "Ágio de cerca de 30% (uma fonte) + parcelas + INCC",
      risk: "Alto se a carta não for conferida: risco de golpe",
      asset: "Dinheiro para o ágio",
    },
  },
  {
    id: "home-equity",
    title: "Home equity (crédito com garantia de imóvel)",
    summary: "Empréstimo usando um imóvel que o cliente já tem como garantia.",
    pros: [
      "Juros menores que crédito pessoal.",
      "Prazos longos, até 240 meses.",
      "Dinheiro liberado rápido.",
      "Livre para usar na obra.",
    ],
    cons: [
      "Se não pagar, perde o imóvel (alienação fiduciária).",
      "Cerca de 1,1% a 1,8% ao mês em fontes comerciais.",
      "Empresta cerca de 60% do valor de avaliação (a confirmar).",
      "Custos de avaliação e de cartório.",
    ],
    whoFor: "Quem já tem imóvel quitado e renda segura.",
    reference: "Cerca de 1,1% a 1,8% ao mês, até 240 meses (referência).",
    requirements: "Imóvel quitado e avaliado, com documentação regular, e renda comprovada.",
    warning: "Só use se a parcela couber no orçamento com folga. O imóvel fica como garantia.",
    learnMoreUrl: "https://www.bcb.gov.br/cidadaniafinanceira",
    compare: {
      speed: "Rápido",
      cost: "Cerca de 1,1% a 1,8% ao mês (referência)",
      risk: "Alto: você pode perder o imóvel",
      asset: "Imóvel já quitado",
    },
  },
  {
    id: "cooperativas",
    title: "Cooperativas de crédito (Sicoob e Sicredi)",
    summary: "Financiamento de construção por cooperativas, para associados.",
    pros: [
      "O Sicoob financia construção até 80% da avaliação em até 20 anos (outra página fala em 90%).",
      "O Sicredi cita até 90% em terreno próprio.",
      "Aceitam FGTS (Sicoob).",
      "Atendimento próximo.",
    ],
    cons: [
      "Prazo menor que o da Caixa.",
      "Taxas não confirmadas.",
      "É preciso ser associado.",
      "Correção pelo INCC na construção.",
    ],
    whoFor: "Quem tem relacionamento com a cooperativa.",
    reference: "Até 80% a 90% da avaliação, em até 20 anos (referência, taxas não confirmadas).",
    requirements: "Ser associado e apresentar terreno e projeto, como nos demais financiamentos.",
    learnMoreUrl: "https://www.sicoob.com.br/",
    compare: {
      speed: "Médio",
      cost: "Taxas não confirmadas, correção pelo INCC",
      risk: "Médio: o imóvel fica em garantia",
      asset: "Terreno com matrícula",
    },
  },
  {
    id: "bancos-privados",
    title: "Bancos privados (Itaú, Bradesco, Santander, Banco do Brasil)",
    summary: "Financiamento imobiliário de bancos privados.",
    pros: [
      "Alternativa se a Caixa negar.",
      "Às vezes taxa competitiva para renda alta.",
    ],
    cons: [
      "Taxas de 11,6% a 13,6% ao ano em fontes comerciais.",
      "Alguns bancos não financiam obra em terreno próprio (confirmar com cada um).",
      "Exigem projeto e alvará.",
    ],
    whoFor: "Quem foi recusado pela Caixa ou tem conta de alta renda.",
    reference: "De 11,6% a 13,6% ao ano (referência, fontes comerciais).",
    requirements: "Projeto, alvará, terreno com matrícula e renda comprovada.",
    learnMoreUrl: "https://www.bcb.gov.br/cidadaniafinanceira",
    compare: {
      speed: "Lento",
      cost: "De 11,6% a 13,6% ao ano (referência)",
      risk: "Médio: o imóvel fica em garantia",
      asset: "Terreno com matrícula",
    },
  },
  {
    id: "reforma-casa-brasil",
    title: "Reforma Casa Brasil (ampliação e reforma)",
    summary: "Crédito do governo para reformar e ampliar a casa.",
    pros: ["Juros baixos, de 0,82% a 0,99% ao mês.", "Prazo de até 72 meses."],
    cons: [
      "Não serve para construir casa nova.",
      "Valor de até R$ 50 mil.",
      "Limite de renda de R$ 13 mil na faixa popular.",
    ],
    whoFor: "Quem vai ampliar ou reformar o que já tem.",
    reference: "De 0,82% a 0,99% ao mês, até 72 meses, até R$ 50 mil (referência).",
    requirements: "Imóvel existente e renda dentro do limite do programa.",
    warning: "Não serve para construir casa nova.",
    learnMoreUrl: "https://www.gov.br/cidades/pt-br",
    compare: {
      speed: "Médio",
      cost: "De 0,82% a 0,99% ao mês (referência)",
      risk: "Baixo a médio",
      asset: "Casa existente para reformar",
    },
  },
  {
    id: "permuta",
    title: "Permuta de terreno por área construída",
    summary:
      "O dono entrega o terreno, ou parte dele, a um construtor e recebe unidades prontas em troca.",
    pros: ["Não precisa de dinheiro para construir.", "Usa o terreno como pagamento."],
    cons: [
      "O cliente abre mão de parte do terreno.",
      "Exige contrato bem feito e um construtor de confiança.",
      "Não é uma forma de crédito.",
    ],
    whoFor: "Quem tem terreno grande e não tem capital. Não serve a quem não tem terreno.",
    reference: "Sem juros. O custo é a parte do terreno entregue.",
    requirements: "Terreno próprio regularizado e contrato revisado por advogado.",
    learnMoreUrl: "https://www.bcb.gov.br/cidadaniafinanceira",
    compare: {
      speed: "Depende",
      cost: "Sem juros, paga com parte do terreno",
      risk: "Médio: depende do contrato e do construtor",
      asset: "Terreno grande",
    },
  },
  {
    id: "consignado-fgts",
    title: "Consignado com FGTS em garantia ou antecipação do saque-aniversário",
    badge: "Complemento, não resolve a obra",
    summary: "Empréstimo com parte do FGTS como garantia.",
    pros: ["Juros limitados, até 1,99% ao mês no consignado do trabalhador com FGTS em garantia."],
    cons: [
      "Valor pequeno para uma obra, apenas parte do saldo.",
      "O governo propôs acabar com o saque-aniversário.",
      "Restrições e carências.",
    ],
    whoFor: "Complemento de um valor pequeno.",
    reference: "Até 1,99% ao mês (referência).",
    requirements: "Saldo de FGTS e adesão às regras da modalidade.",
    learnMoreUrl: "https://www.fgts.gov.br/",
    compare: {
      speed: "Rápido",
      cost: "Até 1,99% ao mês (referência)",
      risk: "Médio: reduz o seu FGTS",
      asset: "Saldo de FGTS",
    },
  },
];

export const CAPITAL_COMPARE_NOTE =
  "Consórcio e carta contemplada tendem a ter o menor custo total, mas o financiamento resolve quando há pressa.";

export const CAPITAL_COMPARE_MAX = 3;

/** Perguntas da triagem (no máximo 5, respostas por toque). */
export type ScreeningKey = "terreno" | "fgts" | "imovel" | "pressa" | "valor";

export interface ScreeningQuestion {
  key: ScreeningKey;
  label: string;
  options: Array<{ value: string; label: string }>;
}

export const CAPITAL_SCREENING: ScreeningQuestion[] = [
  {
    key: "terreno",
    label: "Você já tem terreno?",
    options: [
      { value: "quitado", label: "Sim, quitado" },
      { value: "financiado", label: "Sim, financiado" },
      { value: "nao", label: "Não" },
    ],
  },
  {
    key: "fgts",
    label: "Você tem FGTS e trabalha com carteira assinada há 3 anos ou mais?",
    options: [
      { value: "sim", label: "Sim" },
      { value: "nao", label: "Não" },
      { value: "nao_sei", label: "Não sei" },
    ],
  },
  {
    key: "imovel",
    label: "Você já é dono de algum imóvel residencial?",
    options: [
      { value: "sim", label: "Sim" },
      { value: "nao", label: "Não" },
    ],
  },
  {
    key: "pressa",
    label: "Você tem pressa para começar a obra?",
    options: [
      { value: "agora", label: "Preciso começar agora" },
      { value: "esperar", label: "Posso esperar 1 a 3 anos" },
    ],
  },
  {
    key: "valor",
    label: "Qual valor de crédito você precisa?",
    options: [
      { value: "ate300", label: "Até 300 mil" },
      { value: "300a1000", label: "300 mil a 1 milhão" },
      { value: "acima1000", label: "Acima de 1 milhão" },
    ],
  },
];
