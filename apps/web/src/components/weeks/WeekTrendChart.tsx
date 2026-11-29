import React from 'react';
import { formatPercent } from '../../lib/format';
import { formatDate, formatDateRange } from '../../lib/date-utils';
import type { WeekWithMetrics } from '../../types/week';

interface WeekTrendChartProps {
  /** Semanas em qualquer ordem; o gráfico usa as encerradas e a ativa, em ordem cronológica. */
  weeks: WeekWithMetrics[];
  maxWeeks?: number;
}

const GRID_LINES = [100, 50, 0];

/**
 * Evolução do progresso semanal: uma barra por semana (encerradas + ativa), eixo único de 0 a 100%.
 */
export function WeekTrendChart({ weeks, maxWeeks = 12 }: WeekTrendChartProps) {
  const points = weeks
    .filter((w) => w.status === 'CLOSED' || w.status === 'ACTIVE')
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(-maxWeeks);

  const closed = points.filter((w) => w.status === 'CLOSED');
  const average =
    closed.length > 0
      ? closed.reduce((sum, w) => sum + w.metrics.progressRate, 0) / closed.length
      : null;

  if (points.length === 0) {
    return null;
  }

  const latest = points[points.length - 1];

  return (
    <section
      aria-labelledby="trend-title"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="trend-title" className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Progresso por semana
        </h2>
        {average !== null && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Média das semanas encerradas:{' '}
            <strong className="font-semibold text-slate-900 dark:text-slate-100">{formatPercent(average)}</strong>
          </p>
        )}
      </div>

      <div className="mt-5 flex gap-3" aria-hidden="true">
        {/* Eixo Y */}
        <div className="relative h-40 w-9 shrink-0 text-right text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
          {GRID_LINES.map((v) => (
            <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - v}%` }}>
              {v}%
            </span>
          ))}
        </div>

        <div className="relative flex-1">
          {/* Linhas de grade */}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex h-40 flex-col justify-between">
            {GRID_LINES.map((v) => (
              <div
                key={v}
                className={`h-px w-full ${v === 0 ? 'bg-slate-300 dark:bg-slate-700' : 'bg-slate-100 dark:bg-slate-800'}`}
              />
            ))}
          </div>

          {/* Barras */}
          <div className="relative flex h-40 items-end gap-0.5">
            {points.map((week) => {
              const value = Math.min(100, Math.max(0, week.metrics.progressRate));
              const isActive = week.status === 'ACTIVE';
              const isLatest = week.id === latest.id;
              return (
                <div key={week.id} className="group relative flex h-full flex-1 items-end justify-center">
                  {isLatest && (
                    <span
                      className="absolute text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                      style={{ bottom: `calc(${value}% + 4px)` }}
                    >
                      {formatPercent(week.metrics.progressRate)}
                    </span>
                  )}
                  <div
                    className={`w-full max-w-6 rounded-t transition-opacity group-hover:opacity-80 ${
                      isActive
                        ? 'bg-indigo-300 dark:bg-indigo-700'
                        : 'bg-indigo-600 dark:bg-indigo-400'
                    }`}
                    style={{ height: `${Math.max(value, 1)}%` }}
                  />
                  {/* Tooltip */}
                  <div className="pointer-events-none absolute bottom-full z-10 mb-2 hidden w-max max-w-52 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] text-white shadow-lg group-hover:block dark:bg-slate-100 dark:text-slate-900">
                    <p className="font-semibold">{formatDateRange(week.startDate, week.endDate)}</p>
                    <p>
                      Progresso {formatPercent(week.metrics.progressRate)} ·{' '}
                      {week.metrics.completedGoals} de {week.metrics.totalGoals} concluídas
                    </p>
                    {isActive && <p className="opacity-80">Semana em andamento</p>}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Eixo X */}
          <div className="mt-1.5 flex gap-0.5 text-[10px] text-slate-400 dark:text-slate-500">
            {points.map((week, index) => (
              <span key={week.id} className="flex-1 truncate text-center">
                {index === 0 || index === points.length - 1 || points.length <= 6
                  ? formatDate(week.startDate).slice(0, 5)
                  : ''}
              </span>
            ))}
          </div>
        </div>
      </div>

      {points.some((w) => w.status === 'ACTIVE') && (
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-indigo-300 dark:bg-indigo-700" aria-hidden="true" />
          Semana em andamento (parcial)
        </p>
      )}

      {/* Tabela acessível com os mesmos dados */}
      <div className="sr-only">
        <table>
          <caption>Progresso por semana</caption>
          <thead>
            <tr>
              <th scope="col">Semana</th>
              <th scope="col">Progresso</th>
              <th scope="col">Metas concluídas</th>
            </tr>
          </thead>
          <tbody>
            {points.map((week) => (
              <tr key={week.id}>
                <td>
                  {formatDateRange(week.startDate, week.endDate)}
                  {week.status === 'ACTIVE' ? ' (em andamento)' : ''}
                </td>
                <td>{formatPercent(week.metrics.progressRate)}</td>
                <td>
                  {week.metrics.completedGoals} de {week.metrics.totalGoals}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
