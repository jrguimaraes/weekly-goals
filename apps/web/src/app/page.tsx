'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { weeksService } from '../services/weeks.service';
import { goalsService } from '../services/goals.service';
import { categoriesService } from '../services/categories.service';
import { WeekStatusBadge } from '../components/weeks/WeekStatusBadge';
import { WeekHud } from '../components/dashboard/WeekHud';
import { CategoryMetricsGrid } from '../components/dashboard/CategoryMetricsGrid';
import { GoalCard } from '../components/goals/GoalCard';
import { GoalQuickList } from '../components/goals/GoalQuickList';
import { GoalNotesModal } from '../components/goals/GoalNotesModal';
import { GoalFormModal } from '../components/goals/GoalFormModal';
import { MoveToBacklogModal } from '../components/goals/MoveToBacklogModal';
import { CloseWeekModal } from '../components/weeks/CloseWeekModal';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Alert } from '../components/ui/Alert';
import { getApiErrorMessage } from '../lib/api-client';
import { formatDateRange, getAutoCloseNotice, isPeriodOver } from '../lib/date-utils';
import { getWeekTimeline } from '../lib/week-progress';
import { sortGoals, type GoalSortMode } from '../lib/goal-utils';
import type { Week, WeekSummary } from '../types/week';
import type { Category } from '../types/category';
import type { Goal } from '../types/goal';

type GoalsView = 'list' | 'cards';
const GOALS_VIEW_STORAGE_KEY = 'home-goals-view';
const GOALS_SORT_STORAGE_KEY = 'home-goals-sort';

export default function HomePage() {
  const [currentWeek, setCurrentWeek] = useState<Week | null>(null);
  const [summary, setSummary] = useState<WeekSummary | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [allWeeks, setAllWeeks] = useState<Week[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [notesGoal, setNotesGoal] = useState<Goal | null>(null);
  const [isGoalFormOpen, setIsGoalFormOpen] = useState(false);
  const [movingGoal, setMovingGoal] = useState<Goal | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [goalsView, setGoalsView] = useState<GoalsView>('list');
  const [goalsSort, setGoalsSort] = useState<GoalSortMode>('priority');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(GOALS_VIEW_STORAGE_KEY);
      if (saved === 'list' || saved === 'cards') {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- preferência lida após a hidratação
        setGoalsView(saved);
      }
      const savedSort = localStorage.getItem(GOALS_SORT_STORAGE_KEY);
      if (savedSort === 'priority' || savedSort === 'category') {
        setGoalsSort(savedSort);
      }
    } catch {
      // Ignora indisponibilidade do localStorage (ex.: navegação privada)
    }
  }, []);

  async function openGoalForm() {
    setError(null);
    try {
      setCategories(await categoriesService.list(true));
      setIsGoalFormOpen(true);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Não foi possível carregar as categorias.'));
    }
  }

  function changeGoalsView(view: GoalsView) {
    setGoalsView(view);
    savePreference(GOALS_VIEW_STORAGE_KEY, view);
  }

  function changeGoalsSort(sort: GoalSortMode) {
    setGoalsSort(sort);
    savePreference(GOALS_SORT_STORAGE_KEY, sort);
  }

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // 1. Busca se há semana ativa
      const activeWeeks = await weeksService.list('ACTIVE');
      const all = await weeksService.list();
      setAllWeeks(all);

      const targetWeek = activeWeeks.length > 0 ? activeWeeks[0] : null;
      setCurrentWeek(targetWeek);

      if (targetWeek) {
        const [summaryData, goalsData] = await Promise.all([
          weeksService.getSummary(targetWeek.id),
          goalsService.listByWeek(targetWeek.id),
        ]);
        setSummary(summaryData);
        setGoals(goalsData);
      } else {
        setSummary(null);
        setGoals([]);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Falha ao carregar os dados do dashboard.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function initialLoad() {
      try {
        const activeWeeks = await weeksService.list('ACTIVE');
        const all = await weeksService.list();
        if (!isMounted) return;
        setAllWeeks(all);

        const targetWeek = activeWeeks.length > 0 ? activeWeeks[0] : null;
        setCurrentWeek(targetWeek);

        if (targetWeek) {
          const [summaryData, goalsData] = await Promise.all([
            weeksService.getSummary(targetWeek.id),
            goalsService.listByWeek(targetWeek.id),
          ]);
          if (!isMounted) return;
          setSummary(summaryData);
          setGoals(goalsData);
        }
      } catch (err) {
        if (isMounted) {
          setError(getApiErrorMessage(err, 'Falha ao carregar os dados do dashboard.'));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    initialLoad();

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleProgressChange(goalId: string, newValue: number) {
    if (!currentWeek) return;
    try {
      const updatedGoal = await goalsService.updateProgress(goalId, newValue);
      setGoals((prev) => prev.map((g) => (g.id === goalId ? updatedGoal : g)));

      // Recarrega o summary do backend para manter sincronia exata dos rates
      const updatedSummary = await weeksService.getSummary(currentWeek.id);
      setSummary(updatedSummary);
      setFeedback('Progresso atualizado com sucesso!');
      setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Falha ao atualizar o progresso da meta.'));
      throw err;
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-28">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-sm text-slate-500 font-medium">
          Carregando semana...
        </p>
      </div>
    );
  }

  // Caso não haja semana ativa
  if (!currentWeek || !summary) {
    const draftWeek =
      allWeeks
        .filter((w) => w.status === 'DRAFT' && !isPeriodOver(w.endDate))
        .sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ?? null;
    const closedWeeks = allWeeks.filter((w) => w.status === 'CLOSED');

    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            Painel Semanal
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Acompanhe a execução, taxas de progresso e metas do ciclo em andamento.
          </p>
        </div>

        {error && <Alert variant="error" message={error} />}

        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-8 sm:p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 mb-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-7 w-7"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>

          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Nenhuma semana ativa no momento
          </h3>

          {draftWeek ? (
            <div className="mt-2 space-y-4">
              <p className="max-w-md mx-auto text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Você possui a semana{' '}
                <strong className="text-slate-800 dark:text-slate-200 font-semibold">
                  {formatDateRange(draftWeek.startDate, draftWeek.endDate)}
                </strong>{' '}
                em fase de planejamento. Ative-a para acompanhar o progresso das suas metas no
                painel principal.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href={`/weeks/${draftWeek.id}`}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                >
                  Ver Metas Planejadas
                </Link>
                <Link
                  href={`/weeks/${draftWeek.id}`}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
                >
                  Abrir e ativar semana
                </Link>
              </div>
            </div>
          ) : closedWeeks.length > 0 ? (
            <div className="mt-2 space-y-4">
              <p className="max-w-md mx-auto text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                O último ciclo semanal foi encerrado. Crie uma nova semana em planejamento para
                organizar suas próximas metas.
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/weeks"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                >
                  Ver semanas anteriores
                </Link>
                <Link
                  href="/weeks"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
                >
                  Criar nova semana
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-2 space-y-4">
              <p className="max-w-md mx-auto text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Cadastre suas primeiras categorias e planeje uma nova semana de metas para
                começar a acompanhar sua produtividade.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/categories"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                >
                  Cadastrar Categorias
                </Link>
                <Link
                  href="/weeks"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
                >
                  Criar primeira semana
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const inProgressGoalsCount = goals.filter((g) => g.status === 'IN_PROGRESS').length;
  const pendingGoalsCount = goals.filter((g) => g.status === 'PENDING').length;
  const timeline = getWeekTimeline(currentWeek.startDate, currentWeek.endDate);
  const canSuggestClosing = timeline.isOver || timeline.daysRemaining === 0;

  return (
    <div className="space-y-8">
      {/* Cabeçalho da Semana Ativa */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Semana atual</span>
            <WeekStatusBadge status={currentWeek.status} size="sm" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            {formatDateRange(currentWeek.startDate, currentWeek.endDate)}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadDashboard}
            title="Atualizar dados"
            aria-label="Atualizar dados"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-500 shadow-xs hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100 transition-colors"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
              <path d="M20 11a8 8 0 0 0-14.9-4M4 5v4h4M4 13a8 8 0 0 0 14.9 4M20 19v-4h-4" />
            </svg>
          </button>
          <Link
            href={`/weeks/${currentWeek.id}`}
            className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
          >
            Gerenciar metas
          </Link>
          <button
            type="button"
            onClick={openGoalForm}
            className="inline-flex items-center rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
          >
            + Nova meta
          </button>
          {canSuggestClosing && (
            <button
              type="button"
              onClick={() => setIsCloseModalOpen(true)}
              className="inline-flex items-center rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
            >
              Encerrar semana e gerar relatório
            </button>
          )}
        </div>
      </div>

      {timeline.isOver && <Alert variant="warning" message={getAutoCloseNotice(currentWeek.endDate)} />}
      {feedback && (
        <Alert variant="success" message={feedback} onDismiss={() => setFeedback(null)} />
      )}
      {error && <Alert variant="error" message={error} />}

      <WeekHud
        progressRate={summary.progressRate}
        completedGoals={summary.completedGoals}
        totalGoals={summary.totalGoals}
        inProgressGoals={inProgressGoalsCount}
        pendingGoals={pendingGoalsCount}
        timeline={timeline}
      />

      {/* Metas da semana */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Metas da semana</h2>
          {goals.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400" aria-hidden="true">
                Ordenar por
              </span>
              <SegmentedControl
                label="Ordenar metas por"
                value={goalsSort}
                onChange={changeGoalsSort}
                options={[
                  ['priority', 'Prioridade'],
                  ['category', 'Categoria'],
                ]}
              />
              <SegmentedControl
                label="Modo de exibição das metas"
                value={goalsView}
                onChange={changeGoalsView}
                options={[
                  ['list', 'Lista'],
                  ['cards', 'Cartões'],
                ]}
              />
            </div>
          )}
        </div>

        {goals.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Nenhuma meta cadastrada para esta semana.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Adicione metas ou aplique suas metas recorrentes para começar.
            </p>
            <Link
              href={`/weeks/${currentWeek.id}`}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
            >
              Cadastrar metas
            </Link>
          </div>
        ) : goalsView === 'list' ? (
          <GoalQuickList
            goals={goals}
            sortBy={goalsSort}
            isWeekClosed={currentWeek.status === 'CLOSED'}
            onProgressChange={handleProgressChange}
            onEditNotes={(g) => setNotesGoal(g)}
            onMoveToBacklog={setMovingGoal}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {sortGoals(goals, goalsSort).map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                isWeekClosed={currentWeek.status === 'CLOSED'}
                onProgressChange={handleProgressChange}
                onEditNotes={(g) => setNotesGoal(g)}
                onMoveToBacklog={setMovingGoal}
              />
            ))}
          </div>
        )}
      </section>

      {/* Progresso por categoria */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Progresso por categoria</h2>
        <CategoryMetricsGrid categories={summary.categories} />
      </section>

      {/* Modal de mover para o backlog */}
      <MoveToBacklogModal
        isOpen={movingGoal !== null}
        onClose={() => setMovingGoal(null)}
        goal={movingGoal}
        weekStatus={currentWeek.status}
        onSuccess={(_backlogGoal, goal) => {
          setFeedback(`Meta "${goal.title}" movida para o backlog.`);
          loadDashboard();
        }}
      />

      {/* Modal de nova meta */}
      <GoalFormModal
        isOpen={isGoalFormOpen}
        onClose={() => setIsGoalFormOpen(false)}
        weekId={currentWeek.id}
        categories={categories}
        isWeekDraft={false}
        onSuccess={(saved) => {
          setFeedback(`Meta "${saved.title}" cadastrada com sucesso!`);
          loadDashboard();
        }}
      />

      {/* Modal de Anotações / Contexto */}
      <GoalNotesModal
        isOpen={Boolean(notesGoal)}
        onClose={() => setNotesGoal(null)}
        goal={notesGoal}
        onSuccess={(updated) => {
          setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
          setFeedback(`Observações da meta "${updated.title}" salvas com sucesso!`);
        }}
      />

      {/* Modal de Fechamento */}
      <CloseWeekModal
        isOpen={isCloseModalOpen}
        onClose={() => setIsCloseModalOpen(false)}
        week={currentWeek}
        onSuccess={() => {
          setIsCloseModalOpen(false);
          loadDashboard();
        }}
      />
    </div>
  );
}

function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignora indisponibilidade do localStorage (ex.: navegação privada)
  }
}

function SegmentedControl<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: [T, string][];
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900"
    >
      {options.map(([optionValue, optionLabel]) => (
        <button
          key={optionValue}
          type="button"
          role="radio"
          aria-checked={value === optionValue}
          onClick={() => onChange(optionValue)}
          className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
            value === optionValue
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          {optionLabel}
        </button>
      ))}
    </div>
  );
}
