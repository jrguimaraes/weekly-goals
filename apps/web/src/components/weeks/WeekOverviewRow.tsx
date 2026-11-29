import React from 'react';
import Link from 'next/link';
import { WeekStatusBadge } from './WeekStatusBadge';
import { Badge } from '../ui/Badge';
import { formatPercent } from '../../lib/format';
import { formatDate, formatDateRange, isPeriodOver } from '../../lib/date-utils';
import type { WeekWithMetrics } from '../../types/week';

interface WeekOverviewRowProps {
  week: WeekWithMetrics;
  onActivate?: (week: WeekWithMetrics) => void;
  onDelete?: (week: WeekWithMetrics) => void;
  today?: Date;
}

const secondaryButton =
  'inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors';

export function WeekOverviewRow({ week, onActivate, onDelete, today = new Date() }: WeekOverviewRowProps) {
  const { metrics } = week;
  const isDraft = week.status === 'DRAFT';
  const isUnusedDraft = isDraft && isPeriodOver(week.endDate, today);
  const width = Math.min(100, Math.max(0, metrics.progressRate));

  let subtitle: string;
  if (week.status === 'CLOSED') {
    subtitle = week.closedAt ? `Encerrada em ${formatDate(week.closedAt)}` : 'Encerrada';
  } else if (week.status === 'ACTIVE') {
    subtitle = 'Semana em andamento';
  } else if (isUnusedDraft) {
    subtitle = 'O período terminou sem a semana ser ativada';
  } else {
    subtitle = 'Em planejamento';
  }

  return (
    <li
      className={`flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-5 ${
        week.status === 'ACTIVE' ? 'bg-emerald-50/40 dark:bg-emerald-950/15' : ''
      }`}
    >
      <div className="min-w-0 sm:w-80">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/weeks/${week.id}`}
            className="text-sm font-bold text-slate-900 hover:text-indigo-700 dark:text-slate-100 dark:hover:text-indigo-300"
          >
            {formatDateRange(week.startDate, week.endDate)}
          </Link>
          {isUnusedDraft ? (
            <Badge variant="neutral" size="sm">
              Não utilizada
            </Badge>
          ) : (
            <WeekStatusBadge status={week.status} size="sm" />
          )}
        </div>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
      </div>

      {/* Resultado */}
      <div className="flex-1">
        {metrics.totalGoals === 0 ? (
          <p className="text-xs text-slate-400 dark:text-slate-500">Sem metas</p>
        ) : isDraft ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {metrics.totalGoals} {metrics.totalGoals === 1 ? 'meta planejada' : 'metas planejadas'}
          </p>
        ) : (
          <div className="flex items-center gap-3">
            <div className="h-2 w-full max-w-56 rounded-full bg-indigo-100 dark:bg-indigo-950/70">
              <div
                className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
                style={{ width: `${width}%` }}
              />
            </div>
            <span className="w-10 shrink-0 text-right text-sm font-semibold text-slate-900 dark:text-slate-100">
              {formatPercent(metrics.progressRate)}
            </span>
            <span className="hidden shrink-0 text-xs text-slate-500 md:inline dark:text-slate-400">
              {metrics.completedGoals} de {metrics.totalGoals} concluídas
            </span>
          </div>
        )}
      </div>

      {/* Ações */}
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        {week.status === 'CLOSED' && (
          <Link
            href={`/weeks/${week.id}/report`}
            className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
          >
            Relatório
          </Link>
        )}
        {isDraft && !isUnusedDraft && onActivate && (
          <button
            type="button"
            onClick={() => onActivate(week)}
            className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
          >
            Ativar
          </button>
        )}
        <Link href={`/weeks/${week.id}`} className={secondaryButton}>
          {week.status === 'CLOSED' ? 'Ver metas' : 'Abrir'}
        </Link>
        {isDraft && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(week)}
            className="inline-flex items-center justify-center rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 transition-colors"
          >
            Excluir
          </button>
        )}
      </div>
    </li>
  );
}
