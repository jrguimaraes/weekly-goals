import React from 'react';
import { formatDate } from '../../lib/date-utils';
import type { GoalPriority } from '../../types/goal';
import type { GoalSnapshot } from '../../types/report';

interface ReportGoalsListProps {
  goals: GoalSnapshot[];
}

const PRIORITY_LABELS: Record<GoalPriority, string> = {
  HIGH: 'Alta',
  MEDIUM: 'Média',
  LOW: 'Baixa',
};

const PRIORITY_WEIGHT: Record<GoalPriority, number> = { HIGH: 3, MEDIUM: 2, LOW: 1 };

type SectionTone = 'completed' | 'partial' | 'pending';

const SECTION_STYLES: Record<SectionTone, { icon: string; iconClass: string; bar: string; track: string }> = {
  completed: {
    icon: 'M5 12l4 4 10-10',
    iconClass: 'bg-emerald-600 text-white dark:bg-emerald-500',
    bar: 'bg-emerald-600 dark:bg-emerald-500',
    track: 'bg-emerald-100 dark:bg-emerald-950/60',
  },
  partial: {
    icon: 'M12 4a8 8 0 0 1 0 16z',
    iconClass: 'bg-indigo-500 text-white dark:bg-indigo-400 dark:text-slate-900',
    bar: 'bg-indigo-600 dark:bg-indigo-400',
    track: 'bg-indigo-100 dark:bg-indigo-950/70',
  },
  pending: {
    icon: 'M7 12h10',
    iconClass: 'bg-slate-400 text-white dark:bg-slate-600',
    bar: 'bg-slate-400 dark:bg-slate-500',
    track: 'bg-slate-100 dark:bg-slate-800',
  },
};

function byPriority(a: GoalSnapshot, b: GoalSnapshot): number {
  return (
    (PRIORITY_WEIGHT[b.priority] ?? 0) - (PRIORITY_WEIGHT[a.priority] ?? 0) ||
    (a.categoryName ?? '').localeCompare(b.categoryName ?? '', 'pt-BR')
  );
}

/**
 * Detalhamento das metas do relatório em três blocos (concluídas, parciais e não realizadas),
 * ordenadas por prioridade, com resultado, descrição e contexto registrado.
 */
export function ReportGoalsList({ goals }: ReportGoalsListProps) {
  const completedGoals = goals.filter((g) => g.status === 'COMPLETED').sort(byPriority);
  const inProgressGoals = goals.filter((g) => g.status === 'IN_PROGRESS').sort(byPriority);
  const pendingGoals = goals.filter((g) => g.status === 'PENDING').sort(byPriority);

  return (
    <div className="space-y-4">
      <GoalSection
        tone="completed"
        title={`Metas Concluídas (${completedGoals.length})`}
        goals={completedGoals}
        emptyText="Nenhuma meta foi concluída integralmente neste ciclo."
      />
      <GoalSection
        tone="partial"
        title={`Metas Parciais (${inProgressGoals.length})`}
        goals={inProgressGoals}
        emptyText="Nenhuma meta parcial neste ciclo."
      />
      <GoalSection
        tone="pending"
        title={`Metas Não Realizadas (${pendingGoals.length})`}
        goals={pendingGoals}
        emptyText="Excelente! Nenhuma meta ficou sem realização neste ciclo."
      />
    </div>
  );
}

function StatusIcon({ tone }: { tone: SectionTone }) {
  const styles = SECTION_STYLES[tone];
  return (
    <span
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${styles.iconClass}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill={tone === 'partial' ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={tone === 'partial' ? 0 : 3}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-3 w-3"
      >
        <path d={styles.icon} />
      </svg>
    </span>
  );
}

function GoalSection({
  tone,
  title,
  goals,
  emptyText,
}: {
  tone: SectionTone;
  title: string;
  goals: GoalSnapshot[];
  emptyText: string;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs print:overflow-visible print:shadow-none dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 break-after-avoid page-break-after-avoid dark:border-slate-800 dark:bg-slate-800/40">
        <StatusIcon tone={tone} />
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</h3>
      </div>

      {goals.length === 0 ? (
        <p className="px-4 py-4 text-center text-xs text-slate-500 dark:text-slate-400">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {goals.map((goal) => (
            <GoalRow key={goal.id} goal={goal} tone={tone} />
          ))}
        </ul>
      )}
    </section>
  );
}

function GoalRow({ goal, tone }: { goal: GoalSnapshot; tone: SectionTone }) {
  const styles = SECTION_STYLES[tone];
  const isExceeded = goal.type === 'QUANTITY' && goal.currentValue > goal.targetValue;
  const extra = isExceeded ? goal.currentValue - goal.targetValue : 0;
  const percentage = goal.targetValue > 0 ? Math.round((goal.currentValue / goal.targetValue) * 100) : 0;
  const hasNotes = Boolean(goal.notes && goal.notes.trim().length > 0);

  return (
    <li className="break-inside-avoid page-break-inside-avoid px-4 py-3">
      <div className="print-row flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="print-main min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h4 className="text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">{goal.title}</h4>
            {goal.priority === 'HIGH' && (
              <span className="rounded-full border border-red-200 bg-red-50 px-1.5 py-px text-[10px] font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
                Alta prioridade
              </span>
            )}
          </div>

          <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400">
            {goal.categoryName && (
              <>
                <span className="font-medium text-slate-700 dark:text-slate-300">{goal.categoryName}</span>
                {(goal.priority !== 'HIGH' || goal.completedAt) && <span aria-hidden="true">·</span>}
              </>
            )}
            {goal.priority !== 'HIGH' && (
              <span>Prioridade {PRIORITY_LABELS[goal.priority] ?? goal.priority}</span>
            )}
            {goal.postponedAt && (
              <>
                {(goal.priority !== 'HIGH' || Boolean(goal.categoryName)) && <span aria-hidden="true">·</span>}
                <span>Movida para o backlog em {formatDate(goal.postponedAt)}</span>
              </>
            )}
            {goal.completedAt && (
              <>
                {goal.priority !== 'HIGH' && <span aria-hidden="true">·</span>}
                <span>Concluída em {formatDate(goal.completedAt)}</span>
              </>
            )}
          </p>

          {goal.description && (
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{goal.description}</p>
          )}

          {hasNotes && (
            <blockquote className="mt-1.5 rounded-r-lg border-l-2 border-indigo-400 bg-indigo-50/60 px-3 py-1.5 text-xs leading-relaxed text-slate-700 print:bg-transparent dark:border-indigo-500 dark:bg-indigo-950/30 dark:text-slate-300">
              <span className="mr-1 font-semibold text-slate-900 dark:text-slate-100">Observação:</span>
              <span className="whitespace-pre-wrap italic">{goal.notes}</span>
            </blockquote>
          )}
        </div>

        <div className="print-aside flex shrink-0 flex-col items-start gap-1.5 sm:w-40 sm:items-end">
          {goal.postponedAt ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Movida para o backlog
            </span>
          ) : goal.type === 'BINARY' ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                goal.status === 'COMPLETED'
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {goal.status === 'COMPLETED' ? 'Realizada · 100%' : 'Não realizada · 0%'}
            </span>
          ) : (
            <>
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {`${goal.currentValue} de ${goal.targetValue} — ${percentage}%`}
              </span>
              <div className={`h-1.5 w-full max-w-40 rounded-full ${styles.track}`} aria-hidden="true">
                <div
                  className={`h-full rounded-full ${styles.bar}`}
                  style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
                />
              </div>
              {isExceeded && (
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                  {`★ Objetivo superado em +${extra}`}
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </li>
  );
}
