import { NextRequest, NextResponse } from "next/server";

const EXCLUDED_IMAGE_PATTERNS =
  /(logo|icon|favicon|sprite|avatar|badge|pixel|tracking|whatsapp|facebook|instagram|youtube|linkedin|arrow|chevron|close|menu|search|\.svg(\?|$)|\.ico(\?|$)|data:image)/i;

function resolveValidImageUrl(raw: string, baseUrl: string): string | null {
  const cleaned = raw.trim().replace(/&amp;/g, "&");
  if (!cleaned || EXCLUDED_IMAGE_PATTERNS.test(cleaned)) return null;
  try {
    const resolved = new URL(cleaned, baseUrl).toString();
    if (!/^https?:\/\//i.test(resolved)) return null;
    if (EXCLUDED_IMAGE_PATTERNS.test(resolved)) return null;
    return resolved;
  } catch {
    return null;
  }
}

function extractMetaImage(html: string, baseUrl: string): string | null {
  // 1. OpenGraph e Twitter Cards
  const metaPatterns = [
    /<meta[^>]+property=["']og:image:secure_url["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image:secure_url["']/i,
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i,
  ];

  for (const regex of metaPatterns) {
    const match = html.match(regex);
    if (match?.[1]) {
      const url = resolveValidImageUrl(match[1], baseUrl);
      if (url) return url;
    }
  }

  // 2. Preload de imagem de capa (hero)
  const preloadMatches = html.matchAll(
    /<link[^>]+rel=["']preload["'][^>]+as=["']image["'][^>]+href=["']([^"']+)["']/gi
  );
  for (const match of preloadMatches) {
    if (match[1]) {
      const url = resolveValidImageUrl(match[1], baseUrl);
      if (url) return url;
    }
  }

  // 3. JSON-LD ("image": "https://...")
  const jsonLdMatches = html.matchAll(
    /"image"\s*:\s*(?:"([^"]+)"|\[\s*"([^"]+)")/gi
  );
  for (const match of jsonLdMatches) {
    const candidate = match[1] || match[2];
    if (candidate) {
      const url = resolveValidImageUrl(candidate, baseUrl);
      if (url) return url;
    }
  }

  // 4. Primeira imagem fotográfica relevante em <img> (src, data-src, data-lazy-src)
  const imgMatches = html.matchAll(
    /<img[^>]+(?:data-lazy-src|data-src|src)=["']([^"']+\.(?:jpe?g|webp|png)(?:\?[^"']*)?)["']/gi
  );
  for (const match of imgMatches) {
    if (match[1]) {
      const url = resolveValidImageUrl(match[1], baseUrl);
      if (url) return url;
    }
  }

  return null;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const name = (searchParams.get("name") || "").trim();
  const city = (searchParams.get("city") || "").trim();
  const state = (searchParams.get("state") || "SP").trim();
  const website = (searchParams.get("website") || "").trim();

  let imageUrl: string | null = null;
  let googleRating: number | null = null;
  let googleReviewsCount: number | null = null;
  const fallbackMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${name} ${city} ${state}`
  )}`;
  let googleMapsUrl = fallbackMapsUrl;

  // 1. Tenta puxar avaliações e foto oficial do Google Places API (se chave estiver configurada)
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
          if (place.photos?.[0]?.name) {
            imageUrl = `https://places.googleapis.com/v1/${place.photos[0].name}/media?maxWidthPx=900&key=${apiKey}`;
          }
        }
      }
    } catch {
      // Segue para tentativa no site oficial
    }
  }

  // 2. Se ainda não tiver foto, extrai imagem oficial do site do empreendimento
  if (!imageUrl && website && /^https?:\/\//i.test(website)) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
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
        imageUrl = extractMetaImage(html, finalUrl);
      }
    } catch {
      // Ignora caso o site oficial bloqueie requisição server-side
    }
  }

  return NextResponse.json(
    {
      imageUrl,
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
