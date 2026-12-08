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
  const fallbackMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${name} ${city} ${state}`
  )}`;
  let googleMapsUrl = fallbackMapsUrl;

  // 1. Prioridade máxima: fotos reais do Google Maps / Google Places API
  const apiKey =
    process.env.GOOGLE_PLACES_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY;

  if (apiKey && name) {
    try {
      const placesRes = await fetch(
        "https://places.googleapis.com/v1/places:searchText",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": apiKey,
            "X-Goog-FieldMask":
              "places.rating,places.userRatingCount,places.googleMapsUri,places.photos",
          },
          body: JSON.stringify({
            textQuery: `${name}, ${city} - ${state}, Brasil`,
            languageCode: "pt-BR",
          }),
          next: { revalidate: 86400 },
        }
      );

      if (placesRes.ok) {
        const data = (await placesRes.json()) as {
          places?: Array<{
            rating?: number;
            userRatingCount?: number;
            googleMapsUri?: string;
            photos?: Array<{ name: string }>;
          }>;
        };
        const place = data.places?.[0];
        if (place) {
          if (typeof place.rating === "number") googleRating = place.rating;
          if (typeof place.userRatingCount === "number") {
            googleReviewsCount = place.userRatingCount;
          }
          if (place.googleMapsUri) googleMapsUrl = place.googleMapsUri;
          if (place.photos && place.photos.length > 0) {
            const placePhotos = place.photos
              .slice(0, 6)
              .map(
                (p) =>
                  `https://places.googleapis.com/v1/${p.name}/media?maxWidthPx=900&key=${apiKey}`
              );
            imageCandidates.push(...placePhotos);
            imageUrl = placePhotos[0] || null;
          }
        }
      }
    } catch {
      // Segue para tentativa no site oficial
    }
  }

  // 2. Site oficial: extrai apenas fotografias reais (.jpg/.webp) de portaria, condomínio, lazer e vista aérea
  if (website && /^https?:\/\//i.test(website)) {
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
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=43200",
      },
    }
  );
}
