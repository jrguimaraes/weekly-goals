import React from 'react';
import { formatPercent } from '../../lib/format';
import type { ReportSnapshot } from '../../types/report';

interface ReportHighlightsProps {
  report: ReportSnapshot;
}

export function ReportHighlights({ report }: ReportHighlightsProps) {
  // 1. Pontos Positivos (estritamente metas de alta prioridade concluídas ou metas que superaram o valor)
  const positiveHighlights: { key: string; text: React.ReactNode }[] = [];

  const positiveGoals = report.goals.filter((g) => {
    const isHighCompleted = g.status === 'COMPLETED' && g.priority === 'HIGH';
    const isExceeded = g.type === 'QUANTITY' && g.currentValue > g.targetValue;
    return isHighCompleted || isExceeded;
  });

  for (const goal of positiveGoals) {
    const isExceeded = goal.type === 'QUANTITY' && goal.currentValue > goal.targetValue;

    if (isExceeded) {
      const extra = goal.currentValue - goal.targetValue;
      const percentage =
        goal.targetValue > 0
          ? Math.round((goal.currentValue / goal.targetValue) * 100)
          : 0;

      positiveHighlights.push({
        key: `pos-${goal.id}`,
        text: (
          <span>
            <strong>{goal.title}</strong>
            {goal.priority === 'HIGH' ? ' (Alta prioridade)' : ''}{' '}
            {`superou o objetivo em `}<strong>{`+${extra}`}</strong>{' '}
            {`(${goal.currentValue} de ${goal.targetValue} — ${percentage}%).`}
          </span>
        ),
      });
    } else {
      // Alta prioridade concluída (sem exceder)
      positiveHighlights.push({
        key: `pos-${goal.id}`,
        text: (
          <span>
            <strong>{goal.title}</strong> (Alta prioridade): meta concluída com sucesso
            {goal.type === 'QUANTITY' ? ` (${goal.currentValue} de ${goal.targetValue} — 100%).` : '.'}
          </span>
        ),
      });
    }
  }

  if (positiveHighlights.length === 0) {
    positiveHighlights.push({
      key: 'no-positive',
      text: <span>Nenhuma meta de alta prioridade concluída ou superada neste ciclo.</span>,
    });
  }

  // 2. Pontos de Atenção
  const attentionHighlights: { key: string; text: React.ReactNode }[] = [];

  // Metas não realizadas
  const pendingGoals = report.goals.filter((g) => g.status === 'PENDING');
  if (pendingGoals.length > 0) {
    attentionHighlights.push({
      key: 'pending-summary',
      text: (
        <span>
          <strong>{`${pendingGoals.length} ${pendingGoals.length === 1 ? 'meta não realizada' : 'metas não realizadas'}`}</strong> {`no período.`}
        </span>
      ),
    });
  }

  // Categorias com baixa conclusão (< 50%)
  const lowCategories = report.categories.filter(
    (c) => c.totalGoals > 0 && c.completionRate < 50
  );
  for (const cat of lowCategories) {
    attentionHighlights.push({
      key: `low-cat-${cat.categoryId}`,
      text: (
        <span>
          <strong>{`${cat.categoryName}:`}</strong> {`conclusão de ${formatPercent(cat.completionRate)} (${cat.completedGoals} de ${cat.totalGoals} ${cat.totalGoals === 1 ? 'meta cumprida' : 'metas cumpridas'}).`}
        </span>
      ),
    });
  }

  if (attentionHighlights.length === 0) {
    attentionHighlights.push({
      key: 'no-attention',
      text: <span>Nenhum ponto crítico identificado. Excelente ritmo de execução!</span>,
    });
  }

  return (
    <section aria-labelledby="report-highlights-title" className="break-inside-avoid page-break-inside-avoid space-y-3">
      <h2 id="report-highlights-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
        Destaques da Semana
      </h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 print:grid-cols-2">
        <HighlightCard
          title="Pontos Positivos"
          tone="positive"
          icon="M5 12l4 4 10-10"
          items={positiveHighlights}
        />
        <HighlightCard
          title="Pontos de Atenção"
          tone="attention"
          icon="M12 6v7m0 4.5v.5"
          items={attentionHighlights}
        />
      </div>
    </section>
  );
}

const HIGHLIGHT_TONES = {
  positive: {
    card: 'border-emerald-200 dark:border-emerald-900/70',
    header: 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300',
    icon: 'bg-emerald-600 text-white dark:bg-emerald-500',
    bullet: 'bg-emerald-500',
  },
  attention: {
    card: 'border-amber-200 dark:border-amber-900/70',
    header: 'bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-300',
    icon: 'bg-amber-500 text-white dark:bg-amber-500',
    bullet: 'bg-amber-500',
  },
} as const;

function HighlightCard({
  title,
  tone,
  icon,
  items,
}: {
  title: string;
  tone: keyof typeof HIGHLIGHT_TONES;
  icon: string;
  items: { key: string; text: React.ReactNode }[];
}) {
  const styles = HIGHLIGHT_TONES[tone];
  return (
    <div
      className={`overflow-hidden rounded-xl border bg-white shadow-xs print:shadow-none dark:bg-slate-900 ${styles.card}`}
    >
      <div className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold ${styles.header}`}>
        <span className={`flex h-5 w-5 items-center justify-center rounded-full ${styles.icon}`} aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3 w-3"
          >
            <path d={icon} />
          </svg>
        </span>
        {title}
      </div>
      <ul className="space-y-2 px-4 py-3 text-sm leading-snug text-slate-700 print:text-xs dark:text-slate-300">
        {items.map((h) => (
          <li key={h.key} className="flex items-start gap-2">
            <span className={`mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-full ${styles.bullet}`} aria-hidden="true" />
            <span>{h.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
