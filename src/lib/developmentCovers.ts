/**
 * Capas dos loteamentos escolhidas manualmente (plano B enquanto o Google Places
 * está em stand-by). Prioridade: foto aérea; senão portaria, fachada ou área de lazer
 * do próprio empreendimento, sem pessoas. Cada entrada guarda a página de origem.
 *
 * Uso: quando o loteamento não tem capa no banco, esta imagem é usada e gravada
 * em developments.cover_image_url (só se o campo estiver vazio, nunca sobrescreve
 * uma capa definida pelo admin).
 */
export type DevelopmentCover = {
  url: string;
  /** Página onde a foto foi encontrada */
  source: string;
  aerial: boolean;
};

export const DEVELOPMENT_COVERS: Record<string, DevelopmentCover> = {
  "alphaville-indaiatuba": {
    url: "https://alphaville.com.br/wp-content/uploads/2025/10/24-Alphaville-Indaiatuba-Fotomontagem-2-R01-3.jpg",
    source: "https://alphaville.com.br/produto/alphaville-indaiatuba/",
    aerial: true,
  },
  "alphaville-casas-dom-pedro-0": {
    url: "https://alphaville.com.br/wp-content/uploads/2024/09/DJI_2238-HDR.jpg",
    source: "https://alphaville.com.br/produto/casas-alphaville-dom-pedro-0/",
    aerial: true,
  },
  "alphaville-terras-alpha-ribeirao-preto": {
    url: "https://alphaville.com.br/wp-content/uploads/2024/09/Alphaville_Ribeirao_Preto_Fotomontagem_HR.jpg",
    source: "https://alphaville.com.br/produto/terras-alpha-ribeirao-preto/",
    aerial: true,
  },
  "alphaville-campinas": {
    url: "https://alphaville.com.br/wp-content/uploads/2025/01/IMA-ALPHAVILLE_CAMPINAS-VIA_PRIMARIA_FUNDO-ALTA.jpg",
    source: "https://alphaville.com.br/produto/lotes-comerciais-parque-alphaville-campinas/",
    aerial: false,
  },
  "alphaville-sorocaba": {
    url: "https://www.saluimoveis.com.br/img/galeria/salu_soft/1200/saluimoveis.b-cdn.net%2Fkenlo-backup%2Fcondominios%2F9472541_000_17382504.jpg",
    source: "https://www.saluimoveis.com.br/es/empreendimento/alphaville-nova-esplanada-2-parque-santa-marcia-votorantim/0cf1ccd2-4608-4f9e-90da-ef923cf30cc9",
    aerial: false,
  },
  "altavista-itu": {
    url: "https://altavistaitu.com.br/src/assets/images/lazer/24-sistema-de-lazer.jpg",
    source: "https://altavistaitu.com.br/",
    aerial: false,
  },
  "altavista-reserva": {
    url: "https://altavistaitu.com.br/src/assets/images/entrada.jpg",
    source: "https://altavistaitu.com.br/",
    aerial: false,
  },
  "boa-vista-estates-porto-feliz": {
    url: "https://s3.us-east-2.amazonaws.com/real-estate-sales.jhsfstatic.com/assets/Clube_Esportivo_Vista_03_R01_6ab3700bcc.webp",
    source: "https://realestate.jhsf.com.br/en/ventures/52-boa-vista-estates",
    aerial: false,
  },
  "boa-vista-village-porto-feliz": {
    url: "https://boavistavillage-media.jhsf.io/DJI_0970_scaled_79e310b054.jpg",
    source: "https://boavistavillage.com.br/",
    aerial: true,
  },
  "bosque-dos-jatobas-jundiai": {
    url: "https://i.ytimg.com/vi/WGbjrMU-nEM/maxresdefault.jpg",
    source: "https://www.youtube.com/watch?v=WGbjrMU-nEM",
    aerial: false,
  },
  "campos-de-santo-antonio": {
    url: "https://cdn.imoview.com.br/wimoveis/Imoveis/27003/3w501-lateral-do-drone-1710518635.jpg?1710518635",
    source: "https://silvanacarvalho.com.br/",
    aerial: true,
  },
  "condominio-gramado-campinas": {
    url: "https://sitesdomercado.com.br/condominio-639733a2bf96d545628b48b2-imagens_484554.jpg",
    source: "https://imobiliariavivendas.com.br/condominio/condominio-chacara-gramado/",
    aerial: false,
  },
  "ecovillage-jundiai": {
    url: "https://img.kenlo.io/VWRCUkQ2Tnp3d1BJRDBJVe1szkhnWr9UfpZS9ftWwjXgr7v5Znen3XVcMHllDVRJJeIbi3YwVYEtu01c+thU2woEy+83QK+arRnXz7ijt8qchl6b5r3ktuie-O7kXsTgyKMw-KXeGEG+kLR+b94LD3dzIslGaEbVetiiYGp-jRSNlFz3U5RMSFVI-CI7tQtw9niCc7Wxz2Iiwh2KL9jHiHW9FILjARlTJLMNAdIz7EIJ8RC9W0J8p0oF7Jq1qTLdaOenJpi9yWxNWAZ8vJq+TqjzwtiOK59nSeUyO3cb51URUaJf1-aKA+9jrwcLou-TCwSW3hrDkec3f8vtBcFNm6MDkBCSErYY40yzlIzH1aKkbkqAYVc4-OvO--OwOPrxHPyjJyWfhZRGpM3WIMdeYNj2SDQdAyYvcHdBuwix6KuY8Bq5J2jK5EpASAjY3pxt5Gx0ZxoY85ECsD22mYrjORLKH8iPgBhFINuv0Wox+A==.jpg",
    source: "https://www.imobiliariajapi.com.br/condominio/eco-village-2-casas-jundiai-3-quartos-120-a-160-m/18574465-RERQ",
    aerial: false,
  },
  "ecoville-club-residence": {
    url: "https://static.wixstatic.com/media/0af7d2_3d6387771ce84c0da238f556299c40b6~mv2.jpg/v1/fill/w_2140,h_1204,al_c/0af7d2_3d6387771ce84c0da238f556299c40b6~mv2.jpg",
    source: "https://www.loteamentoecovilleclub.com.br/",
    aerial: false,
  },
  "fazenda-alvorada-porto-feliz": {
    url: "https://cdn.imoview.com.br/wimoveis/Condominios/24/sc-37.jpg?1719967393",
    source: "https://silvanacarvalho.com.br/empreendimento/24/",
    aerial: false,
  },
  "fazenda-boa-vista-porto-feliz": {
    url: "https://s3.us-east-2.amazonaws.com/real-estate-sales.jhsfstatic.com/assets/fazenda_boa_vista_1370607705.webp",
    source: "https://realestate.jhsf.com.br/en/ventures/81-fazenda-boa-vista",
    aerial: false,
  },
  "fazenda-da-grama-itupeva": {
    url: "https://jpgarcia.com.br/resize-post.php?path=public/uploads/blog/capas/grama-143912.jpg&width=1200&height=450",
    source: "https://jpgarcia.com.br/post.php?id=27&post=Conheca-o-condominio-Fazenda-da-Grama-em-Itupeva-",
    aerial: false,
  },
  "gardenville-itu": {
    url: "https://i.ytimg.com/vi/WTrk4t_H7Bo/maxresdefault.jpg",
    source: "https://www.youtube.com/watch?v=WTrk4t_H7Bo",
    aerial: false,
  },
  "helvetia-park-indaiatuba": {
    url: "https://cdn.imoview.com.br/wimoveis/Condominios/72/condominio-helvetia-park-indaiatuba-sp-5.jpeg?1643291046",
    source: "https://silvanacarvalho.com.br/empreendimento/72/condominio-helvetia-park-%E2%80%93-indaiatuba/",
    aerial: false,
  },
  "helvetia-polo-country-indaiatuba": {
    url: "https://cdn.imoview.com.br/wimoveis/Condominios/87/sc3c-24.jpg?1759178322",
    source: "https://silvanacarvalho.com.br/empreendimento/87/condominio-helvetia-polo-country-%E2%80%93-indaiatuba/",
    aerial: false,
  },
  "ibiti-royal-park-sorocaba": {
    url: "https://aepatrimonio.com.br/media/aepatrimonio/2023/06/ibiti-banner-1024x576.png",
    source: "https://aepatrimonio.com.br/blog/ae-patrimonio/ibiti-royal-park-um-dos-condominios-mais-procurados-de-sorocaba/",
    aerial: false,
  },
  "jardim-paulista-3-indaiatuba": {
    url: "https://swatoperacoesimobiliarias.com.br/jardim-paulista-3/hero.jpg",
    source: "https://swatoperacoesimobiliarias.com.br/empreendimentos/jardim-paulista-3-indaiatuba",
    aerial: false,
  },
  "miraj-paulinia": {
    url: "https://mirajpaulinia.com.br/wp-content/uploads/2023/03/01_Clube-Aerea-1-scaled.jpg",
    source: "https://mirajpaulinia.com.br/",
    aerial: true,
  },
  "ninho-verde-i-eco-residence": {
    url: "https://corretoralexandregoncalves.com.br/ninho-verde-1-eco-residence/imagens/visao-aerea-clube-ninho-verde-1-eco-residence.webp",
    source: "https://corretoralexandregoncalves.com.br/ninho-verde-1-eco-residence/",
    aerial: true,
  },
  "ninho-verde-ii-eco-residence": {
    url: "https://www.momentum.com.br/files/large/f44cb2a0db38803cb666aa724ca6291b.jpg",
    source: "https://www.momentum.com.br/empreendimento/ninho-verde-ii",
    aerial: false,
  },
  "parque-das-hortensias-itupeva": {
    url: "https://www.elissalles.com.br/imagens/parque-das-hortencias-itupeva(1).jpg",
    source: "https://www.elissalles.com.br/blog-conteudo/4316/bairro-parque-das-hortencias",
    aerial: false,
  },
  "parque-ytu-xapada": {
    url: "https://www.parqueytuxapada.com.br/arquivos/mkt_hom-galery-aerea-3-min.jpg",
    source: "https://www.parqueytuxapada.com.br/",
    aerial: true,
  },
  "portal-do-paraiso-jundiai": {
    url: "https://imgs2.cdn-imobibrasil.com.br/imagens/imoveis/202602260951025974.jpeg",
    source: "https://www.homebrokers.com.br/mobile/imovel/4041323/terreno-em-condominio-venda-jundiai-sp-portal-do-paraiso-ii",
    aerial: false,
  },
  "quinta-da-baroneza-braganca": {
    url: "https://nabaroneza.com.br/storage/242462464f4f4ce5600a9497a34d050e_cropped_2019-03-15_09h19m48s.jpg",
    source: "https://nabaroneza.com.br/",
    aerial: false,
  },
  "reserva-ipanema-sorocaba": {
    url: "https://i.ytimg.com/vi/InRfeCYzSdw/maxresdefault.jpg",
    source: "https://www.youtube.com/watch?v=InRfeCYzSdw",
    aerial: false,
  },
  "reserva-petrus-indaiatuba": {
    url: "https://www.concretiza3d.com/wp-content/uploads/2025/06/Pertaria-Condominio-Reserva-Petrus-Indaiatuba-1-1024x644.webp",
    source: "https://www.concretiza3d.com/condominio-reserva-petrus-indaiatuba/",
    aerial: false,
  },
  "residencial-brumana": {
    url: "https://www.casasematibaia.com.br/imagens/imoveis/202411301352328021.png",
    source: "https://www.casasematibaia.com.br/imovel/3325409/residencial-brumana-lotes-atibaia-parcelas-flexiveis",
    aerial: false,
  },
  "residencial-jacarandas-paulinia": {
    url: "https://sitesdomercado.com.br/condominio-5dd7ccd9de7231fa568b4746-imagens_862985.jpg",
    source: "https://davantiimoveis.com.br/condominio/residencial-jacarandas/",
    aerial: false,
  },
  "residencial-saint-patrick-sorocaba": {
    url: "https://www.residencialsaintpatrick.com.br/wp-content/uploads/2017/06/Saint-Patrick-02-Portaria-Ipatinga-conveni%C3%AAncia-a-porta-1.jpg",
    source: "https://www.residencialsaintpatrick.com.br/",
    aerial: false,
  },
  "residencial-una": {
    url: "https://cdn.longitude.com.br/2022/02/24/17/53/f5dfec2ca96047e4d8209fe38601bb2172a51f25.webp",
    source: "https://www.longitude.com.br/imoveis/itu/loteamento/una-itu",
    aerial: false,
  },
  "riviera-de-santa-cristina-i": {
    url: "https://www.momentum.com.br/files/large/c52c14cf89b03f560ce1cdae4b87fdb1.jpg",
    source: "https://www.momentum.com.br/empreendimento/riviera-de-santa-cristina-i",
    aerial: false,
  },
  "riviera-de-santa-cristina-ii": {
    url: "https://www.momentum.com.br/addons/shared_addons/themes/momentum/img/empreendimentos/rivieira_ii/slide_represa_4.webp",
    source: "https://www.momentum.com.br/empreendimento/riviera-de-santa-cristina-ii/mundo-lazer",
    aerial: false,
  },
  "riviera-de-santa-cristina-iii": {
    url: "https://axvliw1bcpyx.objectstorage.sa-vinhedo-1.oci.customer-oci.com/n/axvliw1bcpyx/b/ksi/o/1337/foto_/2022/5670/itai-terreno-condominio-riviera-de-santa-cristina-iii-05-12-2022_13-14-08-10.jpg",
    source: "https://www.estruturaimoveis.net.br/comprar/Itai/Terreno/Condominio/Riviera-de-Santa-Cristina-III/5670",
    aerial: false,
  },
  "riviera-de-santa-cristina-iv": {
    url: "https://www.momentum.com.br/files/large/6f956ba42cd95d8b36de1f85e95e4721.jpg",
    source: "https://www.momentum.com.br/empreendimento/riviera-de-santa-cristina-iv",
    aerial: false,
  },
  "riviera-de-santa-cristina-v": {
    url: "https://www.momentum.com.br/files/large/ea287f47f0a10bf3e881649dd9b9b352.jpg",
    source: "https://www.momentum.com.br/empreendimento/riviera-de-santa-cristina-v",
    aerial: false,
  },
  "riviera-de-santa-cristina-xiii": {
    url: "https://www.momentum.com.br/files/large/796bd5d2338239cf40fa54e352d614e0.jpg",
    source: "https://www.momentum.com.br/empreendimento/riviera-de-santa-cristina-xiii",
    aerial: false,
  },
  "santa-barbara-resort-residence": {
    url: "https://www.momentum.com.br/files/large/391a3c53f97b1382c1a50ca6697cb8ce.jpg",
    source: "https://www.momentum.com.br/empreendimento/santa-barbara-resort-residence",
    aerial: false,
  },
  "senses-atibaia": {
    url: "https://sensesatibaia.com.br/assets/img/rua-residencial.jpg",
    source: "https://sensesatibaia.com.br/",
    aerial: false,
  },
  "swiss-park-campinas": {
    url: "https://swisspark.com.br/wp-content/uploads/2023/01/DJI_0018Resultado.webp",
    source: "https://swisspark.com.br/swiss-park-campinas/",
    aerial: true,
  },
  "terras-da-fazenda-paulinia": {
    url: "https://cdn-ifnld.nitrocdn.com/vscJTZvurDyeeQjNRqJDFnJxsxqqzGmb/assets/images/optimized/rev-f351669/terrasdafazendapaulinia.com.br/wp-content/uploads/2022/06/PORTARIA.jpg",
    source: "https://terrasdafazendapaulinia.com.br/",
    aerial: false,
  },
  "terras-de-santa-cristina-v": {
    url: "https://www.momentum.com.br/files/large/e3c8ecdcc579f25b406f8d7f2ac8815d.jpg",
    source: "https://www.momentum.com.br/empreendimento/riviera-de-santa-cristina-v",
    aerial: false,
  },
  "terras-de-sao-jose-ii-itu": {
    url: "https://cdn.imoview.com.br/wimoveis/Condominios/3/condominio-terras-de-sao-jose-ii-itu-sp-13.jpg?1690560194",
    source: "https://silvanacarvalho.com.br/empreendimento/3/condominio-terras-de-sao-jose-ii-%E2%80%93-itu/",
    aerial: false,
  },
  "terras-de-sao-jose-itu": {
    url: "https://cdn.imoview.com.br/wimoveis/Condominios/4/condominio-terras-de-sao-jose-i-itu-sp-12.jpg?1690557439",
    source: "https://silvanacarvalho.com.br/empreendimento/4/condominio-terras-de-sao-jose-i-%E2%80%93-itu/",
    aerial: false,
  },
  "vivejo-atibaia": {
    url: "https://cdn.prod.website-files.com/6875578238d079e636916901/68823121fdfb89b1a312a073_mirante%20da%20pedra.webp",
    source: "https://www.terivaurbanismo.com.br/empreendimentos/vivejo-atibaia",
    aerial: false,
  },
};

export function getDevelopmentCover(slug: string | undefined | null): DevelopmentCover | undefined {
  if (!slug) return undefined;
  return DEVELOPMENT_COVERS[slug];
}
