/**
 * Dados do controlador e do encarregado exibidos na Política de Privacidade e no rodapé.
 * Para trocar a empresa responsável, altere só este arquivo.
 */
export const LEGAL_ENTITY = {
  corporateName: "RFB Reformas e Construções Ltda.",
  tradeName: "FastBuild",
  cnpj: "33.291.701/0001-86",
  city: "São Paulo/SP",
};

export const DATA_PROTECTION_OFFICER = {
  name: "Gabriel Evangelista de Queiroz",
  email: "oi@bbmspace.com",
};

/** Prazos de guarda por tipo de dado (Art. 15 e 16 da LGPD). */
export const RETENTION_PERIODS: { data: string; period: string }[] = [
  {
    data: "Ficha da jornada (identificação, contato, estrutura financeira, terreno, projetos e documentos enviados)",
    period:
      "Enquanto o atendimento estiver ativo e por até 24 meses após a última interação, ou até o pedido de exclusão, o que ocorrer primeiro.",
  },
  {
    data: "Dados ligados a contrato ou proposta aceita",
    period:
      "Por 5 anos após o fim da relação, para cumprimento de obrigação legal e defesa em processos (Art. 16, I e II, LGPD; Art. 27 do CDC).",
  },
  {
    data: "Interesse em loteamento e encaminhamento ao corretor",
    period: "Por 12 meses após o registro do interesse, ou até o pedido de exclusão.",
  },
  {
    data: "Agendamento de reunião",
    period: "Por 12 meses após a data da reunião.",
  },
  {
    data: "Conta de acesso (e-mail e senha criptografada)",
    period: "Até o titular encerrar a conta, ou após 24 meses sem acesso.",
  },
  {
    data: "Registro do aceite da política e do consentimento",
    period:
      "Enquanto a ficha existir e por 5 anos após a exclusão, como prova do consentimento (Art. 8º, § 2º, LGPD).",
  },
  {
    data: "Pedido de titular (exclusão, cópia ou correção de dados)",
    period: "Por 5 anos, como comprovação de que o pedido foi atendido (Art. 16, I, LGPD).",
  },
  {
    data: "Registros de acesso à aplicação",
    period: "Por 6 meses (Art. 15 do Marco Civil da Internet).",
  },
  {
    data: "Rascunho salvo no navegador do titular",
    period: "Até o titular limpar os dados do navegador ou excluir a ficha.",
  },
];
