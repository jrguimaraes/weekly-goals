import React from 'react';
import { formatPercent } from '../../lib/format';
import type { ReportSnapshot } from '../../types/report';

interface ReportSummaryMetricsProps {
  report: ReportSnapshot;
}

const STATUS_SEGMENTS = [
  {
    key: 'completed',
    label: (n: number) => (n === 1 ? 'concluída' : 'concluídas'),
    className: 'bg-emerald-600 dark:bg-emerald-500',
  },
  {
    key: 'partial',
    label: (n: number) => (n === 1 ? 'parcial' : 'parciais'),
    className: 'bg-indigo-400 dark:bg-indigo-400',
  },
  {
    key: 'pending',
    label: (n: number) => (n === 1 ? 'não realizada' : 'não realizadas'),
    className: 'bg-slate-300 dark:bg-slate-600',
  },
] as const;

/**
 * Painel principal do relatório: progresso geral em destaque, composição das metas por situação
 * e contagens de apoio.
 */
export function ReportSummaryMetrics({ report }: ReportSummaryMetricsProps) {
  const incompleteGoals = Math.max(0, report.totalGoals - report.completedGoals);
  const counts = {
    completed: report.goals.filter((g) => g.status === 'COMPLETED').length,
    partial: report.goals.filter((g) => g.status === 'IN_PROGRESS').length,
    pending: report.goals.filter((g) => g.status === 'PENDING').length,
  };
  const segmentTotal = counts.completed + counts.partial + counts.pending;
  const fillWidth = Math.min(100, Math.max(0, report.progressRate));

  return (
    <section
      aria-label="Resumo geral"
      className="break-inside-avoid page-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 print:p-4 print:shadow-none dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end print:grid-cols-[1fr_auto] print:items-end print:gap-6">
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Progresso geral</p>
            <p className="text-5xl font-semibold tracking-tight text-slate-900 print:text-4xl dark:text-slate-50">
              {formatPercent(report.progressRate)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Média de avanço das metas da semana</p>
          </div>

          <div
            className="h-3 w-full rounded-full bg-indigo-100 dark:bg-indigo-950/70"
            role="meter"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(fillWidth)}
            aria-label={`Progresso geral de ${formatPercent(report.progressRate)}`}
          >
            <div className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400" style={{ width: `${fillWidth}%` }} />
          </div>

          {segmentTotal > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Situação das metas</p>
              <div className="flex h-2.5 w-full gap-0.5" aria-hidden="true">
                {STATUS_SEGMENTS.filter((s) => counts[s.key] > 0).map((segment) => (
                  <div
                    key={segment.key}
                    className={`h-full rounded-sm first:rounded-l-full last:rounded-r-full ${segment.className}`}
                    style={{ width: `${(counts[segment.key] / segmentTotal) * 100}%` }}
                  />
                ))}
              </div>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                {STATUS_SEGMENTS.map((segment) => (
                  <li key={segment.key} className="inline-flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-sm ${segment.className}`} aria-hidden="true" />
                    <strong className="font-semibold text-slate-900 dark:text-slate-100">{counts[segment.key]}</strong>
                    {segment.label(counts[segment.key])}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <dl className="grid grid-cols-3 gap-3 lg:w-[26rem] print:w-[22rem]">
          <StatTile label="Taxa de conclusão" value={formatPercent(report.completionRate)} detail="metas 100% cumpridas" />
          <StatTile
            label="Metas concluídas"
            value={`${report.completedGoals} / ${report.totalGoals}`}
            detail={report.completedGoals === 1 ? '1 meta finalizada' : `${report.completedGoals} metas finalizadas`}
          />
          <StatTile
            label="Não concluídas"
            value={`${incompleteGoals}`}
            detail={incompleteGoals === 0 ? 'Todas concluídas' : 'parciais ou não realizadas'}
          />
        </dl>
      </div>
    </section>
  );
}

function StatTile({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="flex flex-col justify-between gap-1 rounded-xl bg-slate-50 px-3 py-2.5 print:border print:border-slate-200 print:bg-transparent dark:bg-slate-800/60">
      <dt className="text-[11px] font-medium leading-tight text-slate-500 dark:text-slate-400">{label}</dt>
      <dd>
        <span className="block text-xl font-semibold text-slate-900 dark:text-slate-100">{value}</span>
        <span className="block text-[11px] leading-tight text-slate-500 dark:text-slate-400">{detail}</span>
      </dd>
    </div>
  );
}
