import React from 'react';
import { formatPercent } from '../../lib/format';
import { getPaceStatus, type PaceStatus, type WeekTimeline } from '../../lib/week-progress';

interface WeekHudProps {
  progressRate: number;
  completedGoals: number;
  totalGoals: number;
  inProgressGoals: number;
  pendingGoals: number;
  timeline: WeekTimeline;
}

const PACE_STYLES: Record<PaceStatus, { label: string; className: string; icon: string }> = {
  starting: {
    label: 'Semana começando',
    className:
      'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700',
    icon: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  },
  ahead: {
    label: 'Adiantado',
    className:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    icon: 'M5 12l5-5 5 5M10 7v12',
  },
  'on-track': {
    label: 'No ritmo',
    className:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    icon: 'M5 12l4 4 10-10',
  },
  behind: {
    label: 'Atrás do ritmo',
    className:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
    icon: 'M12 8v5m0 3.5v.5M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  },
};

function describeRemaining(timeline: WeekTimeline): string {
  if (timeline.notStarted) return 'A semana ainda não começou';
  if (timeline.isOver) return 'O período da semana terminou';
  if (timeline.daysRemaining === 0) return `Hoje é ${timeline.todayName}, último dia da semana`;
  if (timeline.daysRemaining === 1) return `Hoje é ${timeline.todayName} · falta 1 dia`;
  return `Hoje é ${timeline.todayName} · faltam ${timeline.daysRemaining} dias`;
}

export function WeekHud({
  progressRate,
  completedGoals,
  totalGoals,
  inProgressGoals,
  pendingGoals,
  timeline,
}: WeekHudProps) {
  const pace = PACE_STYLES[getPaceStatus(progressRate, timeline.expectedRate, timeline.elapsedDays)];
  const fillWidth = Math.min(100, Math.max(0, progressRate));
  const showPace = !timeline.notStarted && totalGoals > 0;

  return (
    <section
      aria-label="Resumo da semana"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Progresso da semana</p>
              <p className="text-5xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                {formatPercent(progressRate)}
              </p>
            </div>
            {showPace && (
              <span
                className={`mb-1.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${pace.className}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path d={pace.icon} />
                </svg>
                {pace.label}
              </span>
            )}
          </div>

          {/* Medidor com marcador do ritmo esperado */}
          <div className="space-y-1.5">
            <div
              className="relative h-3 w-full rounded-full bg-indigo-100 dark:bg-indigo-950/70"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(fillWidth)}
              aria-label={`Progresso de ${formatPercent(progressRate)}; esperado para hoje ${formatPercent(timeline.expectedRate)}`}
            >
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-500 dark:bg-indigo-400"
                style={{ width: `${fillWidth}%` }}
              />
              {showPace && (
                <div
                  className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-slate-900 dark:bg-slate-100"
                  style={{ left: `calc(${timeline.expectedRate}% - 1px)` }}
                  title={`Esperado para hoje: ${formatPercent(timeline.expectedRate)}`}
                />
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{describeRemaining(timeline)}</span>
              {showPace && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3 w-0.5 rounded-full bg-slate-900 dark:bg-slate-100" aria-hidden="true" />
                  Esperado para hoje: {formatPercent(timeline.expectedRate)}
                </span>
              )}
            </div>
          </div>

          {/* Régua de dias */}
          <ol className="grid grid-cols-7 gap-1.5" aria-label="Dias da semana">
            {timeline.days.map((day, index) => (
              <li
                key={index}
                className={`rounded-md py-1 text-center text-[11px] font-semibold uppercase tracking-wide ${
                  day.state === 'today'
                    ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                    : day.state === 'past'
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'bg-slate-50 text-slate-400 dark:bg-slate-800/60 dark:text-slate-500'
                }`}
                aria-current={day.state === 'today' ? 'date' : undefined}
              >
                {day.label}
              </li>
            ))}
          </ol>
        </div>

        {/* Contagens de apoio */}
        <dl className="grid grid-cols-3 gap-3 lg:w-[26rem]">
          <StatTile label="Concluídas" value={`${completedGoals}`} detail={`de ${totalGoals}`} />
          <StatTile label="Em andamento" value={`${inProgressGoals}`} />
          <StatTile label="Sem progresso" value={`${pendingGoals}`} />
        </dl>
      </div>
    </section>
  );
}

function StatTile({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="flex flex-col justify-between gap-1 rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
      <dt className="text-[11px] font-medium leading-tight text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="text-xl font-semibold text-slate-900 dark:text-slate-100">
        {value}
        {detail && <span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-400">{detail}</span>}
      </dd>
    </div>
  );
}
