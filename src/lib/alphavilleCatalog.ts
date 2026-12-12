/**
 * Residenciais Alphaville no estado de SP.
 * Fonte única usada pelo seed do catálogo (loteamentos) e pelo seletor da Etapa 03.
 * Sem preços, metragens ou avaliações inventadas: esses dados entram pelo painel
 * administrativo após validação com o responsável comercial.
 */
export interface AlphavilleResidential {
  slug: string;
  name: string;
  city: string;
  highlight: string;
}

const BARUERI = "Barueri";
const SANTANA = "Santana de Parnaíba";

export const ALPHAVILLE_WEBSITE = "https://www.alphaville.com.br/";

// Loteamentos que não existem e saíram do catálogo. O banco os mantém inativos e o
// navegador os descarta do catálogo salvo de visitas anteriores.
export const RETIRED_DEVELOPMENT_SLUGS: readonly string[] = ["alphaville-residencial-7"];

export const ALPHAVILLE_SP_RESIDENTIALS: AlphavilleResidential[] = [
  // Barueri
  { slug: "residencial-zero", name: "Alphaville Residencial Zero", city: BARUERI, highlight: "Alphaville Barueri" },
  { slug: "residencial-1", name: "Alphaville Residencial 1", city: BARUERI, highlight: "Alphaville Barueri" },
  { slug: "residencial-2", name: "Alphaville Residencial 2", city: BARUERI, highlight: "Alphaville Barueri" },
  { slug: "residencial-3", name: "Alphaville Residencial 3", city: BARUERI, highlight: "Alphaville Barueri" },
  { slug: "residencial-4", name: "Alphaville Residencial 4", city: BARUERI, highlight: "Alphaville Barueri" },
  { slug: "residencial-5", name: "Alphaville Residencial 5", city: BARUERI, highlight: "Alphaville Barueri" },
  { slug: "residencial-6", name: "Alphaville Residencial 6", city: BARUERI, highlight: "Alphaville Barueri" },
  // Não existe Alphaville Residencial 7: a numeração pula do 6 para o 8.
  { slug: "residencial-8", name: "Alphaville Residencial 8", city: BARUERI, highlight: "Alphaville Barueri" },
  { slug: "residencial-9", name: "Alphaville Residencial 9", city: BARUERI, highlight: "Alphaville Barueri" },
  { slug: "conde-1", name: "Alphaville Conde I", city: BARUERI, highlight: "Alphaville Barueri" },
  { slug: "conde-2", name: "Alphaville Conde II", city: BARUERI, highlight: "Alphaville Barueri" },
  { slug: "residencial-plus", name: "Alphaville Residencial Plus", city: BARUERI, highlight: "Alphaville Barueri" },
  { slug: "burle-marx", name: "Alphaville Burle Marx Residencial", city: BARUERI, highlight: "Alphaville Barueri" },
  // Santana de Parnaíba
  { slug: "residencial-10", name: "Alphaville Residencial 10", city: SANTANA, highlight: "Alphaville Santana de Parnaíba" },
  { slug: "residencial-11", name: "Alphaville Residencial 11", city: SANTANA, highlight: "Alphaville Santana de Parnaíba" },
  { slug: "residencial-12", name: "Alphaville Residencial 12", city: SANTANA, highlight: "Alphaville Santana de Parnaíba" },
  { slug: "genesis-1", name: "Alphaville Gênesis I", city: SANTANA, highlight: "Alphaville Santana de Parnaíba" },
  { slug: "genesis-2", name: "Alphaville Gênesis II", city: SANTANA, highlight: "Alphaville Santana de Parnaíba" },
  // Tamboré (divisa Barueri / Santana de Parnaíba)
  ...Array.from({ length: 11 }, (_, idx) => ({
    slug: `tambore-${idx + 1}`,
    name: `Alphaville Tamboré ${idx + 1}`,
    city: BARUERI,
    highlight: "Tamboré (Barueri e Santana de Parnaíba)",
  })),
  { slug: "aldeia-da-serra", name: "Alphaville Aldeia da Serra", city: BARUERI, highlight: "Alphaville Barueri" },
  // Interior e demais cidades de SP
  { slug: "campinas", name: "Alphaville Campinas", city: "Campinas", highlight: "Alphaville Campinas" },
  { slug: "dom-pedro-1", name: "Alphaville Dom Pedro", city: "Campinas", highlight: "Alphaville Campinas" },
  { slug: "dom-pedro-2", name: "Alphaville Dom Pedro 2", city: "Campinas", highlight: "Alphaville Campinas" },
  { slug: "dom-pedro-3", name: "Alphaville Dom Pedro 3", city: "Campinas", highlight: "Alphaville Campinas" },
  { slug: "casas-dom-pedro-0", name: "Casas Alphaville Dom Pedro 0", city: "Campinas", highlight: "Alphaville Campinas" },
  { slug: "indaiatuba", name: "Alphaville Indaiatuba", city: "Indaiatuba", highlight: "Alphaville Indaiatuba" },
  { slug: "itu", name: "Alphaville Itu", city: "Itu", highlight: "Alphaville Itu" },
  { slug: "sorocaba", name: "Alphaville Sorocaba", city: "Sorocaba", highlight: "Alphaville Sorocaba" },
  { slug: "nova-esplanada", name: "Alphaville Nova Esplanada", city: "Votorantim", highlight: "Alphaville Votorantim" },
  { slug: "piracicaba", name: "Alphaville Piracicaba", city: "Piracicaba", highlight: "Alphaville Piracicaba" },
  { slug: "ribeirao-preto", name: "Alphaville Ribeirão Preto", city: "Ribeirão Preto", highlight: "Alphaville Ribeirão Preto" },
  { slug: "terras-alpha-ribeirao-preto", name: "Terras Alpha Ribeirão Preto", city: "Ribeirão Preto", highlight: "Alphaville Ribeirão Preto" },
];
