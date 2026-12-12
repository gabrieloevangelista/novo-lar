import { randomUUID } from "node:crypto";
import type { NeonQueryFunction } from "@neondatabase/serverless";
import { toUuid } from "@/lib/db";

type SqlClient = NeonQueryFunction<false, false>;

/**
 * Registro de auditoria das ferramentas MCP que tocam uma ficha. Vai para activity_logs, a mesma
 * trilha que o painel mostra. O texto nunca leva dados pessoais: só a ferramenta, os campos
 * alterados e o identificador curto de quem chamou.
 */
export async function auditMcpAction(
  sql: SqlClient,
  journeyId: string,
  action: string,
  details: string
): Promise<void> {
  await sql`
    insert into public.activity_logs (id, journey_id, actor_type, actor_name, action, details)
    values (
      ${randomUUID()}::uuid,
      ${toUuid(journeyId)}::uuid,
      'sistema',
      'Integração MCP',
      ${action},
      ${JSON.stringify({ text: details })}::jsonb
    )
  `;
}
