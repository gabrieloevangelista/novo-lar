/**
 * Prazos de guarda da Política de Privacidade (ver RETENTION_PERIODS em legalEntity.ts).
 * Sem imports de propósito: o mesmo SQL roda no Neon e num Postgres local de teste.
 */
type Sql = (strings: TemplateStringsArray, ...values: unknown[]) => PromiseLike<Record<string, unknown>[]>;

async function exists(sql: Sql, table: string) {
  const rows = await sql`select to_regclass(${`public.${table}`}) is not null as ok`;
  return Boolean(rows[0]?.ok);
}

/** Comprovante do consentimento, sem dado legível: fica 5 anos depois que a ficha é apagada */
export async function keepConsentProof(sql: Sql, journeyUuid: string) {
  await sql`
    create table if not exists public.privacy_consent_log (
      journey_id uuid primary key,
      email_hash text not null,
      accepted_at timestamptz,
      erased_at timestamptz not null default now()
    )
  `;
  await sql`
    insert into public.privacy_consent_log (journey_id, email_hash, accepted_at)
    select j.id, encode(sha256(convert_to(lower(coalesce(c.email, '')), 'UTF8')), 'hex'), c.lgpd_accepted_at
    from public.journeys j
    join public.clients c on c.id = j.client_id
    where j.id = ${journeyUuid}::uuid and c.lgpd_accepted
    on conflict (journey_id) do nothing
  `;
}

/**
 * Apaga o que passou do prazo. Ficha contratada nunca sai por aqui: o prazo de 5 anos conta
 * do fim da relação, que o sistema não registra, então a equipe decide.
 */
export async function purgeExpired(sql: Sql, deleteJourney: (journeyId: string) => Promise<unknown>) {
  const done = { journeys: 0, interests: 0, appointments: 0, accounts: 0, requests: 0 };

  if (await exists(sql, "purchase_interests")) {
    const rows = await sql`
      delete from public.purchase_interests where created_at < now() - interval '12 months' returning 1
    `;
    done.interests = rows.length;
  }

  if (await exists(sql, "appointments")) {
    const rows = await sql`
      delete from public.appointments where desired_date < (current_date - interval '12 months') returning 1
    `;
    done.appointments = rows.length;
  }

  if (await exists(sql, "journeys")) {
    // Ficha: 24 meses sem atualização e sem reunião nesse período. Em lotes, para caber no tempo da função
    const expired = await sql`
      select j.id from public.journeys j
      where j.updated_at < now() - interval '24 months'
        and not exists (
          select 1 from public.appointments a
          where a.journey_id = j.id and a.desired_date >= (current_date - interval '24 months')
        )
        and not exists (
          select 1 from public.contracts ct where ct.journey_id = j.id and ct.status::text = 'contratado'
        )
      order by j.updated_at
      limit 50
    `;
    for (const row of expired) {
      await deleteJourney(String(row.id));
      done.journeys += 1;
    }
  }

  // Conta: 24 meses sem criar, alterar ou entrar. Sessões e acesso por assistente caem junto
  if (await exists(sql, "client_users")) {
    const rows = await sql`
      delete from public.client_users u
      where u.created_at < now() - interval '24 months'
        and u.updated_at < now() - interval '24 months'
        and not exists (
          select 1 from public.client_sessions s
          where s.user_id = u.id and (s.created_at >= now() - interval '24 months' or s.expires_at > now())
        )
      returning 1
    `;
    done.accounts = rows.length;
  }

  if (await exists(sql, "privacy_requests")) {
    const rows = await sql`
      delete from public.privacy_requests
      where status in ('concluido', 'recusado') and updated_at < now() - interval '5 years'
      returning 1
    `;
    done.requests = rows.length;
  }

  if (await exists(sql, "privacy_consent_log")) {
    await sql`delete from public.privacy_consent_log where erased_at < now() - interval '5 years'`;
  }

  return done;
}
