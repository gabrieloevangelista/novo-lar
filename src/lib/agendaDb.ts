import { getSql } from "@/lib/db";
import { DEFAULT_AGENDA, sanitizeAgenda, type AgendaSettings } from "@/lib/agenda";

type SqlClient = NonNullable<ReturnType<typeof getSql>>;

let ready = false;

/** Cria a tabela da agenda na primeira utilização (apenas adiciona, não altera dados). */
async function ensureAgendaSchema(sql: SqlClient): Promise<void> {
  if (ready) return;
  await sql`
    create table if not exists public.agenda_settings (
      id integer primary key,
      data jsonb not null,
      updated_at timestamptz not null default now()
    )
  `;
  ready = true;
}

export async function getAgendaSettingsDb(sql: SqlClient): Promise<AgendaSettings> {
  await ensureAgendaSchema(sql);
  const rows = await sql`select data from public.agenda_settings where id = 1`;
  return rows[0] ? sanitizeAgenda(rows[0].data) : DEFAULT_AGENDA;
}

export async function saveAgendaSettingsDb(sql: SqlClient, settings: AgendaSettings): Promise<void> {
  await ensureAgendaSchema(sql);
  await sql`
    insert into public.agenda_settings (id, data, updated_at)
    values (1, ${JSON.stringify(settings)}::jsonb, now())
    on conflict (id) do update set data = excluded.data, updated_at = now()
  `;
}

/** Verdadeiro quando outro agendamento ativo já ocupa a data e o horário. */
export async function isSlotTakenDb(
  sql: SqlClient,
  date: string,
  time: string,
  exceptId: string
): Promise<boolean> {
  const rows = await sql`
    select 1 from public.appointments
    where desired_date = ${date}::date and desired_time = ${time}
      and status <> 'cancelado' and id <> ${exceptId}::uuid
    limit 1
  `;
  return rows.length > 0;
}
