import type { LeadScoreResult, LeadScoreTier } from "@/lib/leads";

const RING_COLOR: Record<LeadScoreTier, string> = {
  quente: "text-emerald-500",
  morno: "text-amber-500",
  aquecimento: "text-orange-500",
  frio: "text-red-500",
};

// Pontuação do lead em uma linha: o anel mostra o quanto falta para 100
export function ScoreBadge({ score }: { score: LeadScoreResult }) {
  return (
    <span
      title={`${score.score} de 100 pontos`}
      aria-label={`${score.score} de 100 pontos, ${score.label}`}
      role="img"
      className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[var(--border-subtle)] bg-white py-1 pl-1 pr-3 shadow-sm"
    >
      <span className="relative grid h-8 w-8 shrink-0 place-items-center" aria-hidden="true">
        <svg viewBox="0 0 36 36" className={`absolute inset-0 h-full w-full -rotate-90 ${RING_COLOR[score.tier]}`}>
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3.5" opacity="0.18" />
          <circle
            cx="18"
            cy="18"
            r="15.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${Math.min(score.score, 100)} 100`}
          />
        </svg>
        <span className="text-[11px] font-bold tabular-nums text-[var(--ink-primary)]">{score.score}</span>
      </span>
      <span className="text-xs font-semibold text-[var(--ink-primary)]" aria-hidden="true">
        {score.label}
      </span>
    </span>
  );
}
