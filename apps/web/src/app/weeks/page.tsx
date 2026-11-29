'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { weeksService } from '../../services/weeks.service';
import { CreateWeekModal } from '../../components/weeks/CreateWeekModal';
import { ActivateWeekModal } from '../../components/weeks/ActivateWeekModal';
import { DeleteWeekModal } from '../../components/weeks/DeleteWeekModal';
import { WeekTrendChart } from '../../components/weeks/WeekTrendChart';
import { WeekOverviewRow } from '../../components/weeks/WeekOverviewRow';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Alert } from '../../components/ui/Alert';
import { getApiErrorMessage } from '../../lib/api-client';
import { formatDateRange } from '../../lib/date-utils';
import type { Week, WeekStatus, WeekWithMetrics } from '../../types/week';

type FilterOption = 'all' | WeekStatus;

const FILTERS: { value: FilterOption; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'ACTIVE', label: 'Em andamento' },
  { value: 'DRAFT', label: 'Em planejamento' },
  { value: 'CLOSED', label: 'Encerradas' },
];

export default function WeeksPage() {
  const [weeks, setWeeks] = useState<WeekWithMetrics[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ message: string; variant: 'success' | 'info' } | null>(null);
  const [filter, setFilter] = useState<FilterOption>('all');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activatingWeek, setActivatingWeek] = useState<Week | null>(null);
  const [deletingWeek, setDeletingWeek] = useState<Week | null>(null);

  const loadWeeks = useCallback(async () => {
    setError(null);
    try {
      setWeeks(await weeksService.overview());
    } catch (err) {
      setError(getApiErrorMessage(err, 'Não foi possível carregar as semanas.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    weeksService
      .overview()
      .then((data) => {
        if (isMounted) setWeeks(data);
      })
      .catch((err) => {
        if (isMounted) setError(getApiErrorMessage(err, 'Não foi possível carregar as semanas.'));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  function handleCreateSuccess(created: Week) {
    setFeedback({
      message: `Semana ${formatDateRange(created.startDate, created.endDate)} criada com as metas recorrentes ativas.`,
      variant: 'success',
    });
    loadWeeks();
  }

  function handleActivateSuccess(activated: Week) {
    setFeedback({
      message: `Semana ${formatDateRange(activated.startDate, activated.endDate)} ativada.`,
      variant: 'success',
    });
    loadWeeks();
  }

  function handleDeleteSuccess(deleted: Week) {
    setFeedback({
      message: `Semana ${formatDateRange(deleted.startDate, deleted.endDate)} excluída.`,
      variant: 'info',
    });
    loadWeeks();
  }

  const counts: Record<FilterOption, number> = {
    all: weeks.length,
    ACTIVE: weeks.filter((w) => w.status === 'ACTIVE').length,
    DRAFT: weeks.filter((w) => w.status === 'DRAFT').length,
    CLOSED: weeks.filter((w) => w.status === 'CLOSED').length,
  };
  const visibleWeeks = filter === 'all' ? weeks : weeks.filter((w) => w.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            Semanas
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Planeje as próximas semanas e acompanhe o resultado das anteriores.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Nova semana
        </button>
      </div>

      {feedback && (
        <Alert variant={feedback.variant} message={feedback.message} onDismiss={() => setFeedback(null)} />
      )}
      {error && <Alert variant="error" message={error} />}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-sm font-medium text-slate-500">Carregando semanas...</p>
        </div>
      ) : error && weeks.length === 0 ? null : weeks.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Nenhuma semana cadastrada</h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Crie sua primeira semana para começar a planejar e acompanhar suas metas.
          </p>
        </div>
      ) : (
        <>
          <WeekTrendChart weeks={weeks} />

          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filtrar semanas por status">
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={filter === value}
                onClick={() => setFilter(value)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filter === value
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800'
                }`}
              >
                {label} <span className="opacity-60">({counts[value]})</span>
              </button>
            ))}
          </div>

          {visibleWeeks.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              Nenhuma semana com este status.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {visibleWeeks.map((week) => (
                <WeekOverviewRow
                  key={week.id}
                  week={week}
                  onActivate={setActivatingWeek}
                  onDelete={setDeletingWeek}
                />
              ))}
            </ul>
          )}
        </>
      )}

      <CreateWeekModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={handleCreateSuccess}
      />
      <ActivateWeekModal
        isOpen={Boolean(activatingWeek)}
        onClose={() => setActivatingWeek(null)}
        week={activatingWeek}
        onSuccess={handleActivateSuccess}
      />
      <DeleteWeekModal
        isOpen={Boolean(deletingWeek)}
        onClose={() => setDeletingWeek(null)}
        week={deletingWeek}
        onSuccess={handleDeleteSuccess}
      />
    </div>
  );
}
