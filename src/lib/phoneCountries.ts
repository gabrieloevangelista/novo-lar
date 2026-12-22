/**
 * Telefone universal: DDI + número nacional (com DDD quando existir).
 * O valor salvo em client.whatsapp tem o formato "+55 (11) 91234-5678" (Brasil)
 * ou "+351 912345678" (demais países). Valores antigos, sem "+", são tratados como Brasil.
 */
export interface PhoneCountry {
  iso: string;
  name: string;
  dial: string;
}

export const PHONE_COUNTRIES: PhoneCountry[] = [
  { iso: "BR", name: "Brasil", dial: "55" },
  { iso: "PT", name: "Portugal", dial: "351" },
  { iso: "US", name: "Estados Unidos", dial: "1" },
  { iso: "CA", name: "Canadá", dial: "1" },
  { iso: "AR", name: "Argentina", dial: "54" },
  { iso: "UY", name: "Uruguai", dial: "598" },
  { iso: "PY", name: "Paraguai", dial: "595" },
  { iso: "CL", name: "Chile", dial: "56" },
  { iso: "BO", name: "Bolívia", dial: "591" },
  { iso: "PE", name: "Peru", dial: "51" },
  { iso: "CO", name: "Colômbia", dial: "57" },
  { iso: "VE", name: "Venezuela", dial: "58" },
  { iso: "EC", name: "Equador", dial: "593" },
  { iso: "MX", name: "México", dial: "52" },
  { iso: "ES", name: "Espanha", dial: "34" },
  { iso: "FR", name: "França", dial: "33" },
  { iso: "IT", name: "Itália", dial: "39" },
  { iso: "DE", name: "Alemanha", dial: "49" },
  { iso: "GB", name: "Reino Unido", dial: "44" },
  { iso: "IE", name: "Irlanda", dial: "353" },
  { iso: "NL", name: "Países Baixos", dial: "31" },
  { iso: "BE", name: "Bélgica", dial: "32" },
  { iso: "CH", name: "Suíça", dial: "41" },
  { iso: "AT", name: "Áustria", dial: "43" },
  { iso: "SE", name: "Suécia", dial: "46" },
  { iso: "NO", name: "Noruega", dial: "47" },
  { iso: "DK", name: "Dinamarca", dial: "45" },
  { iso: "FI", name: "Finlândia", dial: "358" },
  { iso: "PL", name: "Polônia", dial: "48" },
  { iso: "RU", name: "Rússia", dial: "7" },
  { iso: "UA", name: "Ucrânia", dial: "380" },
  { iso: "TR", name: "Turquia", dial: "90" },
  { iso: "AE", name: "Emirados Árabes", dial: "971" },
  { iso: "SA", name: "Arábia Saudita", dial: "966" },
  { iso: "IL", name: "Israel", dial: "972" },
  { iso: "EG", name: "Egito", dial: "20" },
  { iso: "ZA", name: "África do Sul", dial: "27" },
  { iso: "NG", name: "Nigéria", dial: "234" },
  { iso: "AO", name: "Angola", dial: "244" },
  { iso: "MZ", name: "Moçambique", dial: "258" },
  { iso: "CV", name: "Cabo Verde", dial: "238" },
  { iso: "IN", name: "Índia", dial: "91" },
  { iso: "CN", name: "China", dial: "86" },
  { iso: "JP", name: "Japão", dial: "81" },
  { iso: "KR", name: "Coreia do Sul", dial: "82" },
  { iso: "SG", name: "Singapura", dial: "65" },
  { iso: "ID", name: "Indonésia", dial: "62" },
  { iso: "PH", name: "Filipinas", dial: "63" },
  { iso: "AU", name: "Austrália", dial: "61" },
  { iso: "NZ", name: "Nova Zelândia", dial: "64" },
];

export const DEFAULT_PHONE_COUNTRY = PHONE_COUNTRIES[0];

export function findCountry(iso: string): PhoneCountry {
  return PHONE_COUNTRIES.find((c) => c.iso === iso) ?? DEFAULT_PHONE_COUNTRY;
}

function onlyDigits(v: string): string {
  return v.replace(/\D/g, "");
}

/** Separa DDI e número nacional. Valor sem "+" é tratado como Brasil (fichas antigas). */
export function splitPhone(raw: string): { country: PhoneCountry; national: string } {
  const value = (raw || "").trim();
  if (!value.startsWith("+")) {
    return { country: DEFAULT_PHONE_COUNTRY, national: onlyDigits(value) };
  }
  const all = onlyDigits(value);
  const sorted = [...PHONE_COUNTRIES].sort((a, b) => b.dial.length - a.dial.length);
  const match = sorted.find((c) => all.startsWith(c.dial));
  if (!match) return { country: DEFAULT_PHONE_COUNTRY, national: all };
  return { country: match, national: all.slice(match.dial.length) };
}

function maskBrazil(digits: string): string {
  const d = digits.slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Monta o valor salvo: DDI + número nacional já com máscara quando o país é o Brasil. */
export function composePhone(country: PhoneCountry, nationalRaw: string): string {
  const digits = onlyDigits(nationalRaw).slice(0, 15 - country.dial.length);
  const national = country.iso === "BR" ? maskBrazil(digits) : digits;
  return national ? `+${country.dial} ${national}` : `+${country.dial}`;
}

/** Todos os dígitos, com DDI (para wa.me e comparações). */
export function phoneDigitsWithDdi(raw: string): string {
  const { country, national } = splitPhone(raw);
  return `${country.dial}${national}`;
}

/** Brasil exige DDD + número (10 ou 11 dígitos). Demais países: de 6 a 14 dígitos nacionais. */
export function isValidPhone(raw: string): boolean {
  const { country, national } = splitPhone(raw);
  if (country.iso === "BR") return national.length === 10 || national.length === 11;
  return national.length >= 6 && national.length <= 15 - country.dial.length;
}
