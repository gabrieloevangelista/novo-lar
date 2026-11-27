import { NextRequest, NextResponse } from "next/server";

function extractMetaImage(html: string, baseUrl: string): string | null {
  const patterns = [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i,
  ];

  for (const regex of patterns) {
    const match = html.match(regex);
    if (match?.[1]) {
      try {
        return new URL(match[1].trim(), baseUrl).toString();
      } catch {
        continue;
      }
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

  // 2. Se ainda não tiver foto, tenta extrair og:image diretamente do site oficial do empreendimento
  if (!imageUrl && website && /^https?:\/\//i.test(website)) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const siteRes = await fetch(website, {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
        next: { revalidate: 86400 },
      });
      clearTimeout(timer);

      if (siteRes.ok) {
        const html = await siteRes.text();
        imageUrl = extractMetaImage(html, website);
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
