import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/adminAuth";
import { forbidden, guardMutation } from "@/lib/apiGuards";
import { createDataRequest, eraseByEmail, listDataRequests, setDataRequestStatus } from "@/lib/dataRequests";
import { DATA_REQUEST_STATUS, DATA_REQUEST_TYPES, type DataRequestStatus, type DataRequestType } from "@/lib/dataRequestTypes";

export const dynamic = "force-dynamic";

const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** Qualquer pessoa abre um pedido. Nada é apagado aqui: a equipe confere quem pediu antes. */
export async function POST(request: NextRequest) {
  const blocked = guardMutation(request, "privacy-request", {
    maxAttempts: 5,
    windowMs: 15 * 60_000,
    blockDurationMs: 15 * 60_000,
  });
  if (blocked) return blocked;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const name = text(body.name, 120);
    const email = text(body.email, 160).toLowerCase();
    const type = text(body.type, 20) as DataRequestType;
    if (name.length < 3) return fail("Informe o seu nome completo.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Informe um e-mail válido.");
    if (!Object.hasOwn(DATA_REQUEST_TYPES, type)) return fail("Escolha o tipo de pedido.");
    if (body.confirmed !== true) return fail("Confirme que os dados são seus.");

    const protocol = await createDataRequest({
      name,
      email,
      phone: text(body.phone, 30),
      type,
      message: text(body.message, 1500),
    });
    return NextResponse.json({ ok: true, protocol });
  } catch (error) {
    console.error("[privacy request]", error instanceof Error ? error.message : "erro");
    return fail("Não foi possível registrar o pedido. Envie um e-mail ao encarregado.", 500);
  }
}

export async function GET(request: NextRequest) {
  if (!getAdminFromRequest(request)) return forbidden();
  try {
    return NextResponse.json({ ok: true, requests: await listDataRequests() }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[privacy list]", error instanceof Error ? error.message : "erro");
    return fail("Não foi possível carregar os pedidos.", 500);
  }
}

/** Atualiza a situação ou, com `erase`, apaga os dados do e-mail do pedido e o conclui. */
export async function PATCH(request: NextRequest) {
  const blocked = guardMutation(request, "privacy-admin");
  if (blocked) return blocked;
  if (!getAdminFromRequest(request)) return forbidden();
  try {
    const body = (await request.json()) as { id?: string; status?: string; erase?: boolean };
    const item = (await listDataRequests()).find((r) => r.id === body.id);
    if (!item) return fail("Pedido não encontrado.", 404);

    if (body.erase) {
      const result = await eraseByEmail(item.email);
      if (!result.ok) return fail(result.error, 409);
      await setDataRequestStatus(item.id, "concluido");
      return NextResponse.json({ ok: true, journeys: result.journeys });
    }
    const status = body.status as DataRequestStatus;
    if (!Object.hasOwn(DATA_REQUEST_STATUS, status)) return fail("Situação inválida.");
    await setDataRequestStatus(item.id, status);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[privacy update]", error instanceof Error ? error.message : "erro");
    return fail("Não foi possível concluir a ação.", 500);
  }
}
