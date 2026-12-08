import { NextRequest, NextResponse } from "next/server";

// Valida estritamente o formato oficial de resource name de foto do Google Places v1 (evita SSRF)
const VALID_PLACE_PHOTO_NAME = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const name = (searchParams.get("name") || "").trim();
  const requestedWidth = Number(searchParams.get("w") || "1200");
  const maxWidthPx = Number.isFinite(requestedWidth)
    ? Math.max(200, Math.min(1600, Math.round(requestedWidth)))
    : 1200;

  if (!VALID_PLACE_PHOTO_NAME.test(name)) {
    return NextResponse.json({ error: "Parâmetro de foto inválido." }, { status: 400 });
  }

  const apiKey =
    process.env.GOOGLE_PLACES_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Serviço de fotos não configurado." }, { status: 503 });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const upstream = await fetch(
      `https://places.googleapis.com/v1/${name}/media?maxWidthPx=${maxWidthPx}&key=${encodeURIComponent(
        apiKey
      )}`,
      {
        signal: controller.signal,
        redirect: "follow",
        next: { revalidate: 86400 },
      }
    );
    clearTimeout(timer);

    if (!upstream.ok) {
      return NextResponse.json({ error: "Foto indisponível." }, { status: 404 });
    }

    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    if (!contentType.startsWith("image/")) {
      return NextResponse.json({ error: "Conteúdo inválido." }, { status: 400 });
    }

    const bytes = await upstream.arrayBuffer();
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=43200",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Falha ao carregar foto." }, { status: 502 });
  }
}
