import { NextRequest, NextResponse } from "next/server";

const EXCLUDED_IMAGE_PATTERNS =
  /(logo|logotipo|marca|brand|icon|icone|favicon|sprite|avatar|badge|selo|selos|pixel|tracking|waze|maps|google-maps|rota|como-chegar|whatsapp|facebook|instagram|youtube|linkedin|twitter|tiktok|arrow|chevron|close|menu|search|placeholder|loader|spinner|flag|bandeira|patrocin|apoio|parceir|incentivo|esporte|ministerio|governo|prefeitura|creci|footer|rodape|certificad|premio|btn|button|qr-?code|app-store|google-play|\.svg(\?|$)|\.ico(\?|$)|\.gif(\?|$)|data:image)/i;

const PRIORITY_PHOTO_PATTERNS =
  /(portaria|condominio|residencial|loteamento|fachada|aerea|aerial|drone|vista|implantacao|entrada|clube|club|lazer|piscina|lago|golfe|golf|campo|bosque|paisagismo|alameda|parque|resort|marina|represa|banner|hero|galeria|gallery|empreendimento|destaque|slide|cover)/i;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function stableHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function resolveValidImageUrl(
  raw: string,
  baseUrl: string,
  allowPng: boolean
): string | null {
  const cleaned = raw.trim().replace(/&amp;/g, "&").replace(/^['"]|['"]$/g, "");
  if (!cleaned || cleaned.length < 6 || EXCLUDED_IMAGE_PATTERNS.test(cleaned)) {
    return null;
  }
  try {
    const resolved = new URL(cleaned, baseUrl).toString();
    if (!/^https?:\/\//i.test(resolved)) return null;
    if (EXCLUDED_IMAGE_PATTERNS.test(resolved)) return null;
    if (!allowPng && /\.png(\?|$)/i.test(resolved)) return null;
    return resolved;
  } catch {
    return null;
  }
}

interface ScoredPhoto {
  url: string;
  score: number;
}

interface AerialSelectionCacheEntry {
  bestUrl: string;
  isAerial: boolean;
  expiresAt: number;
}

const aerialSelectionCache = new Map<string, AerialSelectionCacheEntry>();

/**
 * Usa Gemini Vision (gemini-2.5-flash) para inspecionar miniaturas das fotos do Google Places
 * e identificar com precisão qual é a foto aérea / de drone do residencial ou resort.
 * Se a chave Gemini não estiver habilitada ou exceder o tempo limite, retorna null silenciosamente
 * para manter o fallback por proporção panorâmica.
 */
async function pickBestAerialPhotoWithAI(
  devKey: string,
  devName: string,
  candidates: Array<{ fetchUrl: string; finalUrl: string }>,
  placesApiKey: string
): Promise<{ bestUrl: string; isAerial: boolean } | null> {
  const geminiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    placesApiKey;
  if (!geminiKey || candidates.length <= 1) return null;

  const sample = candidates.slice(0, 6);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);

  try {
    // Baixa miniaturas/imagens leves em paralelo para inspeção visual rápida
    const fetchedImages = await Promise.all(
      sample.map(async (item, index) => {
        try {
          const res = await fetch(item.fetchUrl, {
            signal: controller.signal,
            redirect: "follow",
          });
          if (!res.ok) return null;
          const contentType = res.headers.get("content-type") || "image/jpeg";
          if (!contentType.startsWith("image/")) return null;
          const arrayBuffer = await res.arrayBuffer();
          if (arrayBuffer.byteLength < 2000 || arrayBuffer.byteLength > 450_000) return null;
          return {
            index,
            mimeType: contentType.split(";")[0],
            data: Buffer.from(arrayBuffer).toString("base64"),
          };
        } catch {
          return null;
        }
      })
    );

    const validImages = fetchedImages.filter(
      (img): img is { index: number; mimeType: string; data: string } => img !== null
    );
    if (validImages.length <= 1) return null;

    const parts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [
      {
        text: `Você é um curador visual de imóveis de alto padrão. Analise as ${validImages.length} fotos numeradas abaixo do empreendimento "${devName}".
Objetivo: escolher a MELHOR FOTO AÉREA / DE DRONE (vista superior mostrando o loteamento, condomínio, resort, lago, área verde, clube ou implantação geral).
Se nenhuma foto for aérea, escolha a melhor foto panorâmica externa de paisagem/arquitetura do empreendimento (evite placas, logotipos, interiores fechados, pessoas ou fotos tremidas).
Responda APENAS um JSON válido no formato: {"bestIndex": <número do índice original>, "isAerial": <true ou false>}`,
      },
    ];

    for (const img of validImages) {
      parts.push({ text: `Índice ${img.index}:` });
      parts.push({ inlineData: { mimeType: img.mimeType, data: img.data } });
    }

    const aiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        geminiKey
      )}`,
      {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 64,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!aiRes.ok) return null;
    const aiJson = (await aiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const rawText = aiJson.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as {
      bestIndex?: unknown;
      isAerial?: unknown;
    };
    const bestIndex = typeof parsed.bestIndex === "number" ? parsed.bestIndex : -1;
    if (bestIndex < 0 || bestIndex >= sample.length) return null;

    const bestUrl = sample[bestIndex].finalUrl;
    const result = {
      bestUrl,
      isAerial: Boolean(parsed.isAerial),
    };

    aerialSelectionCache.set(devKey, {
      bestUrl,
      isAerial: result.isAerial,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    });

    return result;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function extractRankedSiteImages(
  html: string,
  baseUrl: string,
  devName: string,
  devSlug: string
): string[] {
  const scoredMap = new Map<string, number>();
  const nameTokens = normalizeText(`${devName} ${devSlug}`)
    .split(" ")
    .filter(
      (t) =>
        t.length >= 3 &&
        !["residencial", "condominio", "loteamento", "parque", "santa"].includes(t)
    );

  const addCandidate = (
    rawUrl: string,
    baseScore: number,
    contextText = "",
    allowPng = false
  ) => {
    if (contextText && EXCLUDED_IMAGE_PATTERNS.test(contextText)) return;
    const url = resolveValidImageUrl(rawUrl, baseUrl, allowPng);
    if (!url) return;

    let score = baseScore;
    const haystack = normalizeText(`${url} ${contextText}`);

    if (PRIORITY_PHOTO_PATTERNS.test(haystack)) {
      score += 6;
    }
    if (
      /(portaria|entrada|fachada|aerea|drone|condominio|loteamento|implantacao|resort|marina|represa|clube|piscina)/i.test(
        haystack
      )
    ) {
      score += 5;
    }
    for (const token of nameTokens) {
      if (haystack.includes(token)) {
        score += 5;
      }
    }
    if (/\.(jpe?g|webp)(\?|$)/i.test(url)) {
      score += 3;
    }
    if (/(thumb|mini|small|150x|100x|200x|300x)/i.test(url)) {
      score -= 6;
    }

    // Só aceita fotos com pontuação real de fotografia de empreendimento
    if (score < 9) return;

    const prev = scoredMap.get(url);
    if (prev === undefined || score > prev) {
      scoredMap.set(url, score);
    }
  };

  // 1. OpenGraph e Twitter Cards (preferindo .jpg/.webp; rejeitando logos)
  const metaPatterns = [
    /<meta[^>]+property=["']og:image:secure_url["'][^>]+content=["']([^"']+)["']/gi,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image:secure_url["']/gi,
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/gi,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/gi,
    /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/gi,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/gi,
  ];
  for (const regex of metaPatterns) {
    for (const match of html.matchAll(regex)) {
      if (match[1]) addCandidate(match[1], 10, "og-image", false);
    }
  }

  // 2. Preload de imagens fotográficas de capa (hero)
  for (const match of html.matchAll(
    /<link[^>]+rel=["']preload["'][^>]+as=["']image["'][^>]+href=["']([^"']+)["']/gi
  )) {
    if (match[1]) addCandidate(match[1], 10, "hero-preload", false);
  }

  // 3. JSON-LD ("image": "https://...")
  for (const match of html.matchAll(/"image"\s*:\s*(?:"([^"]+)"|\[\s*"([^"]+)")/gi)) {
    const candidate = match[1] || match[2];
    if (candidate) addCandidate(candidate, 9, "json-ld", false);
  }

  // 4. Tags <img> estritamente fotográficas (.jpg/.jpeg/.webp — bloqueia .png de ícones/logos/patrocinadores)
  for (const match of html.matchAll(/<img\b([^>]+)>/gi)) {
    const attrs = match[1];
    const srcMatch = attrs.match(
      /(?:data-lazy-src|data-original|data-src|src)=["']([^"']+\.(?:jpe?g|webp)(?:\?[^"']*)?)["']/i
    );
    if (!srcMatch?.[1]) continue;

    const altMatch = attrs.match(/alt=["']([^"']*)["']/i);
    const classMatch = attrs.match(/class=["']([^"']*)["']/i);
    const widthMatch = attrs.match(/width=["']?(\d+)/i);
    if (widthMatch && Number(widthMatch[1]) > 0 && Number(widthMatch[1]) < 360) {
      continue;
    }

    const context = `${altMatch?.[1] || ""} ${classMatch?.[1] || ""}`;
    addCandidate(srcMatch[1], 6, context, false);
  }

  // 5. CSS background-image: url(...) fotográfico (.jpg/.jpeg/.webp)
  for (const match of html.matchAll(
    /background-image\s*:\s*url\(([^)]+\.(?:jpe?g|webp)(?:\?[^)]*)?)\)/gi
  )) {
    if (match[1]) addCandidate(match[1], 7, "background-banner", false);
  }

  const ranked: ScoredPhoto[] = Array.from(scoredMap.entries())
    .map(([url, score]) => ({ url, score }))
    .sort((a, b) => b.score - a.score);

  return ranked.slice(0, 10).map((item) => item.url);
}

const MULTI_PROJECT_ROOT_DOMAINS = new Set([
  "alphaville.com.br",
  "www.alphaville.com.br",
  "longitude.com.br",
  "www.longitude.com.br",
  "terivaurbanismo.com.br",
  "www.terivaurbanismo.com.br",
  "teriva.com.br",
  "www.teriva.com.br",
  "realestate.jhsf.com.br",
  "guardaempreendimentos.com.br",
  "www.guardaempreendimentos.com.br",
  "brlempreendimentos.com.br",
  "www.brlempreendimentos.com.br",
  "swisspark.com.br",
  "www.swisspark.com.br",
  "momentum.com.br",
  "www.momentum.com.br",
]);

function buildPlacePhotoProxyUrl(photoName: string, width = 1200): string {
  return `/api/place-photo?name=${encodeURIComponent(photoName)}&w=${width}`;
}

/**
 * Proteção anti-SSRF: permite apenas URLs HTTP/HTTPS públicas válidas,
 * bloqueando IPs privados, loopback, link-local (AWS/GCP metadata 169.254.169.254) e domínios internos.
 */
function isSafePublicHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "[::1]" ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^0\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Evita raspar a home genérica de incorporadoras com dezenas de projetos,
 * pois isso traz fotos de outros empreendimentos errados no card.
 * Páginas específicas (ex.: momentum.com.br/empreendimento/riviera-de-santa-cristina-xiii) continuam permitidas.
 */
function isGenericDeveloperHomepage(website: string): boolean {
  try {
    const parsed = new URL(website);
    const host = parsed.hostname.toLowerCase();
    const cleanPath = parsed.pathname.replace(/\/+$/, "");
    return MULTI_PROJECT_ROOT_DOMAINS.has(host) && cleanPath.length === 0;
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const name = (searchParams.get("name") || "").trim();
  const slug = (searchParams.get("slug") || "").trim();
  const city = (searchParams.get("city") || "").trim();
  const state = (searchParams.get("state") || "SP").trim();
  const website = (searchParams.get("website") || "").trim();

  let imageUrl: string | null = null;
  let imageCandidates: string[] = [];
  let googleRating: number | null = null;
  let googleReviewsCount: number | null = null;
  let formattedAddress: string | null = null;
  const fallbackMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${name} ${city} ${state}`
  )}`;
  let googleMapsUrl = fallbackMapsUrl;

  // 1. Prioridade máxima: fotos reais do Google Maps / Google Places API
  const apiKey =
    process.env.GOOGLE_PLACES_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY;

  if (apiKey && name) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const placesRes = await fetch(
        "https://places.googleapis.com/v1/places:searchText",
        {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": apiKey,
            "X-Goog-FieldMask":
              "places.rating,places.userRatingCount,places.googleMapsUri,places.formattedAddress,places.photos",
          },
          body: JSON.stringify({
            textQuery: `${name}, ${city} - ${state}, Brasil`,
            languageCode: "pt-BR",
          }),
          next: { revalidate: 86400 },
        }
      );
      clearTimeout(timer);

      if (placesRes.ok) {
        const data = (await placesRes.json()) as {
          places?: Array<{
            rating?: number;
            userRatingCount?: number;
            googleMapsUri?: string;
            formattedAddress?: string;
            photos?: Array<{
              name: string;
              widthPx?: number;
              heightPx?: number;
            }>;
          }>;
        };
        const place = data.places?.[0];
        // Diagnóstico temporário: quantas fotos o Google devolveu (sem dados pessoais nem chave)
        console.info(
          "[Places diag]",
          JSON.stringify({
            dev: name,
            places: data.places?.length ?? 0,
            photosFirst: place?.photos?.length ?? 0,
            photosTop3: (data.places || []).slice(0, 3).map((p) => p.photos?.length ?? 0),
            keys: place ? Object.keys(place) : [],
          })
        );
        // Diagnóstico temporário: pede só as fotos para ver a resposta exata do Google
        if (place && !(place.photos && place.photos.length > 0)) {
          try {
            const photoOnly = await fetch("https://places.googleapis.com/v1/places:searchText", {
              method: "POST",
              cache: "no-store",
              signal: AbortSignal.timeout(4000),
              headers: {
                "Content-Type": "application/json",
                "X-Goog-Api-Key": apiKey,
                "X-Goog-FieldMask": "places.id,places.photos",
              },
              body: JSON.stringify({ textQuery: `${name}, ${city} - ${state}, Brasil`, languageCode: "pt-BR" }),
            });
            const raw = await photoOnly.text();
            let summary: unknown = raw.slice(0, 300);
            try {
              const parsed = JSON.parse(raw) as { places?: Array<{ id?: string; photos?: unknown[] }>; error?: { status?: string; message?: string } };
              summary = parsed.error
                ? { error: parsed.error.status, message: (parsed.error.message || "").slice(0, 200) }
                : { places: parsed.places?.length ?? 0, photos: (parsed.places || []).slice(0, 3).map((p) => p.photos?.length ?? 0), keys: parsed.places?.[0] ? Object.keys(parsed.places[0]) : [] };
            } catch {}
            console.info("[Places diag photos-only]", JSON.stringify({ dev: name, status: photoOnly.status, summary }));
          } catch (e) {
            console.info("[Places diag photos-only]", JSON.stringify({ dev: name, fetchError: e instanceof Error ? e.message : String(e) }));
          }
        }
        if (place) {
          if (typeof place.rating === "number") googleRating = place.rating;
          if (typeof place.userRatingCount === "number") {
            googleReviewsCount = place.userRatingCount;
          }
          if (place.googleMapsUri) googleMapsUrl = place.googleMapsUri;
          if (place.formattedAddress) formattedAddress = place.formattedAddress;
          const placeWithPhotos =
            (place.photos && place.photos.length > 0 ? place : null) ||
            data.places?.slice(1, 3).find((p) => p.photos && p.photos.length > 0);
          if (placeWithPhotos?.photos && placeWithPhotos.photos.length > 0) {
            // Prioriza fotos panorâmicas / widescreen de alta resolução (padrão de drones e vistas aéreas 16:9 / 3:2)
            const scoredPlacePhotos = placeWithPhotos.photos
              .slice(0, 10)
              .map((photo, originalIndex) => {
                const w = photo.widthPx || 0;
                const h = photo.heightPx || 0;
                const ratio = w > 0 && h > 0 ? w / h : 1;
                let score = 0;

                // Formato widescreen de drone (16:9 ~ 1.77 ou 3:2 ~ 1.5)
                if (ratio >= 1.6 && ratio <= 2.35) {
                  score += 50;
                } else if (ratio >= 1.35 && ratio < 1.6) {
                  score += 34;
                } else if (ratio >= 1.15) {
                  score += 18;
                } else {
                  // Fotos verticais ou quadradas vão para o final da galeria
                  score -= 20;
                }

                // Resolução típica de fotos aéreas / profissionais
                if (w >= 2000) score += 25;
                else if (w >= 1400) score += 18;
                else if (w >= 1000) score += 10;
                else if (w > 0 && w < 600) score -= 15;

                // Leve preferência pela ordem de relevância do próprio Google em caso de empate
                score += Math.max(0, 8 - originalIndex);

                return {
                  name: photo.name,
                  url: buildPlacePhotoProxyUrl(photo.name, 1200),
                  score,
                };
              })
              .sort((a, b) => b.score - a.score);

            let placePhotos = scoredPlacePhotos.map((p) => p.url);
            const cacheKey = slug || normalizeText(`${name}-${city}`);
            const cachedAerial = aerialSelectionCache.get(cacheKey);
            let confirmedAerial = false;

            if (
              cachedAerial &&
              cachedAerial.expiresAt > Date.now() &&
              placePhotos.includes(cachedAerial.bestUrl)
            ) {
              placePhotos = [
                cachedAerial.bestUrl,
                ...placePhotos.filter((u) => u !== cachedAerial.bestUrl),
              ];
              confirmedAerial = cachedAerial.isAerial;
            } else if (scoredPlacePhotos.length > 1) {
              const aiPick = await pickBestAerialPhotoWithAI(
                cacheKey,
                name,
                scoredPlacePhotos.map((p) => ({
                  fetchUrl: `https://places.googleapis.com/v1/${p.name}/media?maxWidthPx=320&key=${apiKey}`,
                  finalUrl: p.url,
                })),
                apiKey
              );
              if (aiPick) {
                placePhotos = [
                  aiPick.bestUrl,
                  ...placePhotos.filter((u) => u !== aiPick.bestUrl),
                ];
                confirmedAerial = aiPick.isAerial;
              }
            }

            imageCandidates.push(...placePhotos);
            imageUrl = placePhotos[0] || null;

            // Se o Google Places não trouxe vista aérea confirmada, busca também no site oficial do empreendimento
            if (
              !confirmedAerial &&
              website &&
              isSafePublicHttpUrl(website) &&
              !isGenericDeveloperHomepage(website)
            ) {
              try {
                const siteController = new AbortController();
                const siteTimer = setTimeout(() => siteController.abort(), 5000);
                const siteRes = await fetch(website, {
                  signal: siteController.signal,
                  redirect: "follow",
                  headers: {
                    "User-Agent":
                      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36",
                    Accept: "text/html,application/xhtml+xml",
                    "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
                  },
                  next: { revalidate: 86400 },
                });
                clearTimeout(siteTimer);

                if (siteRes.ok) {
                  const finalUrl = siteRes.url || website;
                  const html = await siteRes.text();
                  const extracted = extractRankedSiteImages(html, finalUrl, name, slug);
                  if (extracted.length > 0) {
                    const siteAerial = extracted.find((u) =>
                      /(aerea|aerial|drone|implantacao|masterplan|vista-aerea)/i.test(u)
                    );
                    if (siteAerial) {
                      imageCandidates = [
                        siteAerial,
                        ...imageCandidates.filter((u) => u !== siteAerial),
                      ];
                      imageUrl = siteAerial;
                    }
                    for (const candidate of extracted) {
                      if (!imageCandidates.includes(candidate)) {
                        imageCandidates.push(candidate);
                      }
                    }
                    if (!siteAerial) {
                      const combinedAI = await pickBestAerialPhotoWithAI(
                        `${cacheKey}-site`,
                        name,
                        [
                          ...extracted.slice(0, 3).map((u) => ({ fetchUrl: u, finalUrl: u })),
                          ...scoredPlacePhotos.slice(0, 3).map((p) => ({
                            fetchUrl: `https://places.googleapis.com/v1/${p.name}/media?maxWidthPx=320&key=${apiKey}`,
                            finalUrl: p.url,
                          })),
                        ],
                        apiKey
                      );
                      if (combinedAI?.isAerial) {
                        imageCandidates = [
                          combinedAI.bestUrl,
                          ...imageCandidates.filter((u) => u !== combinedAI.bestUrl),
                        ];
                        imageUrl = combinedAI.bestUrl;
                      }
                    }
                  }
                }
              } catch {
                // fallback silencioso
              }
            }
          }
        }
      } else {
        const errBody = await placesRes.text().catch(() => "");
        console.warn("[Google Places API]", placesRes.status, errBody.slice(0, 200));
      }
    } catch (err) {
      console.warn("[Google Places fetch error]", err instanceof Error ? err.message : err);
    }
  }

  // 2. Site oficial dedicado: extrai apenas fotografias reais (.jpg/.webp) quando o site pertence a ESTE empreendimento
  if (
    !imageUrl &&
    website &&
    isSafePublicHttpUrl(website) &&
    !isGenericDeveloperHomepage(website)
  ) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);
      const siteRes = await fetch(website, {
        signal: controller.signal,
        redirect: "follow",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
        },
        next: { revalidate: 86400 },
      });
      clearTimeout(timer);

      if (siteRes.ok) {
        const finalUrl = siteRes.url || website;
        const html = await siteRes.text();
        const extracted = extractRankedSiteImages(html, finalUrl, name, slug);
        for (const candidate of extracted) {
          if (!imageCandidates.includes(candidate)) {
            imageCandidates.push(candidate);
          }
        }
      }
    } catch {
      // Ignora caso o site oficial bloqueie requisição server-side
    }
  }

  if (!imageUrl && imageCandidates.length > 0) {
    const idx = slug ? stableHash(slug) % imageCandidates.length : 0;
    imageUrl = imageCandidates[idx];
    imageCandidates = [
      imageCandidates[idx],
      ...imageCandidates.filter((_, i) => i !== idx),
    ];
  }

  return NextResponse.json(
    {
      imageUrl,
      imageCandidates,
      googleRating,
      googleReviewsCount,
      googleMapsUrl,
      formattedAddress,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=43200",
      },
    }
  );
}
