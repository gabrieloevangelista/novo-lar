import { randomUUID } from "crypto";
import { getSql } from "@/lib/db";
import { deleteJourneyDb } from "@/lib/neonRepository";
import type { DataRequest, DataRequestStatus, DataRequestType } from "@/lib/dataRequestTypes";

type Sql = NonNullable<ReturnType<typeof getSql>>;

/** Sem banco (ambiente local), os pedidos ficam só na memória do processo */
const memory: DataRequest[] = [];
let ready = false;

async function ensureSchema(sql: Sql) {
  if (ready) return;
  await sql`
    create table if not exists public.privacy_requests (
      id uuid primary key,
      protocol text not null unique,
      full_name text not null,
      email text not null,
      phone text not null default '',
      request_type text not null,
      message text not null default '',
      status text not null default 'aberto',
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )
  `;
  ready = true;
}

export async function createDataRequest(input: {
  name: string;
  email: string;
  phone: string;
  type: DataRequestType;
  message: string;
}): Promise<string> {
  const id = randomUUID();
  const protocol = `PRIV-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${id.slice(0, 6).toUpperCase()}`;
  const sql = getSql();
  if (!sql) {
    memory.unshift({ id, protocol, createdAt: new Date().toISOString(), status: "aberto", ...input });
    return protocol;
  }
  await ensureSchema(sql);
  await sql`
    insert into public.privacy_requests (id, protocol, full_name, email, phone, request_type, message)
    values (${id}::uuid, ${protocol}, ${input.name}, ${input.email}, ${input.phone}, ${input.type}, ${input.message})
  `;
  return protocol;
}

export async function listDataRequests(): Promise<DataRequest[]> {
  const sql = getSql();
  if (!sql) return memory;
  await ensureSchema(sql);
  const rows = await sql`select * from public.privacy_requests order by created_at desc limit 500`;
  return rows.map((r) => ({
    id: String(r.id),
    protocol: String(r.protocol),
    createdAt: new Date(String(r.created_at)).toISOString(),
    name: String(r.full_name),
    email: String(r.email),
    phone: String(r.phone || ""),
    type: String(r.request_type) as DataRequestType,
    message: String(r.message || ""),
    status: String(r.status) as DataRequestStatus,
  }));
}

export async function setDataRequestStatus(id: string, status: DataRequestStatus) {
  const sql = getSql();
  if (!sql) {
    const item = memory.find((r) => r.id === id);
    if (item) item.status = status;
    return;
  }
  await ensureSchema(sql);
  await sql`update public.privacy_requests set status = ${status}, updated_at = now() where id = ${id}::uuid`;
}

/**
 * Apaga tudo que identifica o titular pelo e-mail: fichas e o que pende delas, interesses,
 * cadastro de cliente e conta de acesso. Ficha contratada tem guarda legal e não é apagada aqui.
 */
export async function eraseByEmail(email: string): Promise<{ ok: true; journeys: number } | { ok: false; error: string }> {
  const sql = getSql();
  if (!sql) return { ok: false, error: "Sem banco de dados neste ambiente." };
  const target = email.trim().toLowerCase();

  const journeys = await sql`
    select j.id, ct.status as contract_status
    from public.journeys j
    join public.clients c on c.id = j.client_id
    left join public.contracts ct on ct.journey_id = j.id
    where lower(c.email) = ${target}
  `;
  if (journeys.some((j) => String(j.contract_status) === "contratado")) {
    return {
      ok: false,
      error: "Há uma ficha contratada com este e-mail. A lei exige guardar parte dos dados; trate o caso manualmente.",
    };
  }

  for (const journey of journeys) await deleteJourneyDb(sql, String(journey.id));
  await sql`delete from public.purchase_interests where lower(client_email) = ${target}`;
  await sql`delete from public.clients where lower(email) = ${target}`;
  // A conta só existe se alguém já se cadastrou; sessões e acesso por assistente caem junto
  const [{ exists }] = await sql`select to_regclass('public.client_users') is not null as exists`;
  if (exists) await sql`delete from public.client_users where lower(email) = ${target}`;

  return { ok: true, journeys: journeys.length };
}
