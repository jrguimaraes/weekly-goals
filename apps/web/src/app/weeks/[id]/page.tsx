'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { weeksService } from '../../../services/weeks.service';
import { goalsService } from '../../../services/goals.service';
import { categoriesService } from '../../../services/categories.service';
import { WeekStatusBadge } from '../../../components/weeks/WeekStatusBadge';
import { GoalList } from '../../../components/goals/GoalList';
import { GoalFormModal } from '../../../components/goals/GoalFormModal';
import { GoalNotesModal } from '../../../components/goals/GoalNotesModal';
import { DeleteGoalModal } from '../../../components/goals/DeleteGoalModal';
import { MoveToBacklogModal } from '../../../components/goals/MoveToBacklogModal';
import { ImportPreviousGoalsModal } from '../../../components/goals/ImportPreviousGoalsModal';
import { CloseWeekModal } from '../../../components/weeks/CloseWeekModal';
import { ActivateWeekModal } from '../../../components/weeks/ActivateWeekModal';
import { DeleteWeekModal } from '../../../components/weeks/DeleteWeekModal';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { Alert } from '../../../components/ui/Alert';
import { getApiErrorMessage } from '../../../lib/api-client';
import { formatDateRange, getAutoCloseNotice, isPeriodOver } from '../../../lib/date-utils';
import type { Week } from '../../../types/week';
import type { Goal, GoalStatus } from '../../../types/goal';
import type { Category } from '../../../types/category';

export default function WeekGoalsPage() {
  const params = useParams();
  const router = useRouter();
  const weekId = typeof params?.id === 'string' ? params.id : Array.isArray(params?.id) ? params.id[0] : '';

  const [week, setWeek] = useState<Week | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ message: string; variant: 'success' | 'info' } | null>(null);

  // Filtros
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  // Modais
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<Goal | null>(null);
  const [movingGoal, setMovingGoal] = useState<Goal | null>(null);
  const [notesGoal, setNotesGoal] = useState<Goal | null>(null);
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isActivateModalOpen, setIsActivateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isApplyingRecurring, setIsApplyingRecurring] = useState(false);


  const loadData = useCallback(
    async (catId: string, status: string) => {
      if (!weekId) return;
      setError(null);
      try {
        const filters = {
          categoryId: catId !== 'all' ? catId : undefined,
          status: status !== 'all' ? (status as GoalStatus) : undefined,
        };

        const [weekData, goalsData, categoriesData] = await Promise.all([
          weeksService.getById(weekId),
          goalsService.listByWeek(weekId, filters),
          categoriesService.list(true),
        ]);

        setWeek(weekData);
        setGoals(goalsData);
        setCategories(categoriesData);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Falha ao carregar as metas e detalhes da semana.'));
      } finally {
        setIsLoading(false);
      }
    },
    [weekId]
  );

  useEffect(() => {
    let isMounted = true;

    async function initialLoad() {
      if (!weekId) return;
      try {
        const filters = {
          categoryId: selectedCategoryId !== 'all' ? selectedCategoryId : undefined,
          status: selectedStatus !== 'all' ? (selectedStatus as GoalStatus) : undefined,
        };

        const [weekData, goalsData, categoriesData] = await Promise.all([
          weeksService.getById(weekId),
          goalsService.listByWeek(weekId, filters),
          categoriesService.list(true),
        ]);

        if (isMounted) {
          setWeek(weekData);
          setGoals(goalsData);
          setCategories(categoriesData);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          setError(getApiErrorMessage(err, 'Falha ao carregar as metas e detalhes da semana.'));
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
  }, [weekId, selectedCategoryId, selectedStatus]);

  function handleCategoryFilterChange(newCatId: string) {
    setSelectedCategoryId(newCatId);
  }

  function handleStatusFilterChange(newStatus: string) {
    setSelectedStatus(newStatus);
  }

  function handleOpenCreate() {
    setEditingGoal(null);
    setIsFormModalOpen(true);
  }

  function handleOpenEdit(goal: Goal) {
    setEditingGoal(goal);
    setIsFormModalOpen(true);
  }

  function handleOpenDelete(goal: Goal) {
    setDeletingGoal(goal);
  }

  function handleMoveToBacklogSuccess(_backlogGoal: unknown, goal: Goal) {
    setFeedback({
      message: `Meta "${goal.title}" movida para o backlog.`,
      variant: 'info',
    });
    loadData(selectedCategoryId, selectedStatus);
  }

  function handleOpenNotes(goal: Goal) {
    setNotesGoal(goal);
  }

  function handleNotesSuccess(updated: Goal) {
    setFeedback({
      message: `Observações da meta "${updated.title}" salvas com sucesso!`,
      variant: 'success',
    });
    setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
  }

  function handleFormSuccess(savedGoal: Goal) {
    setFeedback({
      message: editingGoal
        ? `Meta "${savedGoal.title}" atualizada com sucesso!`
        : `Meta "${savedGoal.title}" cadastrada com sucesso!`,
      variant: 'success',
    });
    loadData(selectedCategoryId, selectedStatus);
  }

  function handleDeleteSuccess(deleted: Goal) {
    setFeedback({
      message: `Meta "${deleted.title}" removida com sucesso.`,
      variant: 'info',
    });
    loadData(selectedCategoryId, selectedStatus);
  }

  async function handleProgressChange(goalId: string, newCurrentValue: number) {
    try {
      const updatedGoal = await goalsService.updateProgress(goalId, newCurrentValue);
      setGoals((prev) =>
        prev.map((g) => (g.id === goalId ? updatedGoal : g))
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Falha ao atualizar o progresso da meta.'));
      throw err;
    }
  }

  function handleCloseWeekSuccess(closedWeek: Week) {
    setWeek(closedWeek);
    setFeedback({
      message: 'Ciclo semanal encerrado com sucesso. Metas permanentemente congeladas e snapshot do relatório consolidado.',
      variant: 'info',
    });
  }

  function handleActivateSuccess(activatedWeek: Week) {
    setWeek(activatedWeek);
    setFeedback({
      message: 'Semana ativada. Agora você já pode registrar o progresso das metas.',
      variant: 'success',
    });
  }

  function handleDeleteWeekSuccess() {
    router.push('/weeks');
  }

  async function handleApplyRecurring() {
    if (!weekId) return;
    setIsApplyingRecurring(true);
    setError(null);
    try {
      const { createdCount } = await weeksService.applyRecurringGoals(weekId);
      setFeedback({
        message:
          createdCount === 0
            ? 'Todas as metas recorrentes ativas já estão nesta semana.'
            : `${createdCount} meta(s) recorrente(s) adicionada(s) à semana.`,
        variant: createdCount === 0 ? 'info' : 'success',
      });
      if (createdCount > 0) {
        await loadData(selectedCategoryId, selectedStatus);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Não foi possível aplicar as metas recorrentes.'));
    } finally {
      setIsApplyingRecurring(false);
    }
  }

  function handleImportSuccess(importedGoals: Goal[]) {
    setFeedback({
      message: `${importedGoals.length} meta(s) importada(s) com sucesso da semana anterior!`,
      variant: 'success',
    });
    loadData(selectedCategoryId, selectedStatus);
  }


  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-sm text-slate-500 font-medium">Carregando metas da semana...</p>
      </div>
    );
  }

  if (error && !week) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Link href="/weeks" className="hover:text-indigo-600 transition-colors">
            ← Voltar para Semanas
          </Link>
        </div>
        <Alert variant="error" message={error} />
      </div>
    );
  }

  if (!week) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Link href="/weeks" className="hover:text-indigo-600 transition-colors">
            ← Voltar para Semanas
          </Link>
        </div>
        <Alert variant="warning" message="Semana não encontrada." />
      </div>
    );
  }

  const isClosed = week.status === 'CLOSED';
  const isDraft = week.status === 'DRAFT';
  const isDraftPastPeriod = isDraft && isPeriodOver(week.endDate);
  const isActivePastPeriod = week.status === 'ACTIVE' && isPeriodOver(week.endDate);
  const secondaryButtonClass =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors';
  const totalGoals = goals.length;
  const completedGoals = goals.filter((g) => g.status === 'COMPLETED').length;
  const inProgressGoals = goals.filter((g) => g.status === 'IN_PROGRESS').length;
  const pendingGoals = goals.filter((g) => g.status === 'PENDING').length;

  return (
    <div className="space-y-8">
      {/* Navegação e Voltar */}
      <div className="flex items-center justify-between">
        <Link
          href="/weeks"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L6.414 9H17a1 1 0 110 2H6.414l3.293 3.293a1 1 0 010 1.414z"
              clipRule="evenodd"
            />
          </svg>
          Voltar para Semanas
        </Link>
        <WeekStatusBadge status={week.status} size="sm" />
      </div>

      {/* Cabeçalho */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            {formatDateRange(week.startDate, week.endDate)}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Gerencie as metas associadas a este ciclo semanal.
          </p>
        </div>

        {!isClosed && (
          <div className="flex flex-wrap items-center gap-2">
            {isDraft && (
              <button
                type="button"
                onClick={() => setIsImportModalOpen(true)}
                className={secondaryButtonClass}
              >
                Importar da semana anterior
              </button>
            )}
            <button
              type="button"
              onClick={handleApplyRecurring}
              disabled={isApplyingRecurring}
              className={secondaryButtonClass}
              title="Adiciona as metas recorrentes ativas que ainda não estão nesta semana"
            >
              {isApplyingRecurring ? <LoadingSpinner size="sm" /> : null}
              Aplicar recorrentes
            </button>
            {isDraft && (
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(true)}
                className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 shadow-xs hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/40 transition-colors"
              >
                Excluir semana
              </button>
            )}
            {week.status === 'ACTIVE' && (
              <button
                type="button"
                onClick={() => setIsCloseModalOpen(true)}
                className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 shadow-xs hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/40 transition-colors"
              >
                Encerrar semana
              </button>
            )}
            {isDraft && (
              <button
                type="button"
                onClick={() => setIsActivateModalOpen(true)}
                className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
              >
                Ativar semana
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
                  clipRule="evenodd"
                />
              </svg>
              Nova Meta
            </button>
          </div>
        )}
      </div>

      {/* Alertas contextuais de status */}
      {isClosed && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/40">
          <div className="space-y-0.5">
            <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">Relatório Consolidado Disponível</span>
            <p className="text-xs text-indigo-700 dark:text-indigo-300">
              Esta semana está encerrada e seu snapshot consolidado de produtividade está disponível para consulta e impressão.
            </p>
          </div>
          <Link
            href={`/weeks/${week.id}/report`}
            className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors shrink-0"
          >
            Visualizar Relatório
          </Link>
        </div>
      )}
      {isDraft && (
        <Alert
          variant={isDraftPastPeriod ? 'warning' : 'info'}
          message={
            isDraftPastPeriod
              ? 'O período desta semana já terminou e ela nunca foi ativada. Você pode excluí-la ou ativá-la para registrar o que foi feito.'
              : 'Semana em planejamento: ajuste as metas e clique em "Ativar semana" quando ela começar. O progresso fica liberado após a ativação.'
          }
        />
      )}

      {isActivePastPeriod && <Alert variant="warning" message={getAutoCloseNotice(week.endDate)} />}

      {/* Notificações de feedback */}
      {feedback && (
        <Alert
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}
      {error && <Alert variant="error" message={error} />}

      {/* Cards de Métricas da Semana */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total de Metas</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">{totalGoals}</p>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">Concluídas</p>
          <p className="mt-1 text-2xl font-bold text-emerald-800 dark:text-emerald-200">{completedGoals}</p>
        </div>
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 shadow-xs dark:border-indigo-900/50 dark:bg-indigo-950/30">
          <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">Em Progresso</p>
          <p className="mt-1 text-2xl font-bold text-indigo-800 dark:text-indigo-200">{inProgressGoals}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pendentes</p>
          <p className="mt-1 text-2xl font-bold text-slate-700 dark:text-slate-300">{pendingGoals}</p>
        </div>
      </div>

      {/* Listagem de Metas com Filtros */}
      <GoalList
        goals={goals}
        categories={categories}
        selectedCategoryId={selectedCategoryId}
        selectedStatus={selectedStatus}
        onCategoryChange={handleCategoryFilterChange}
        onStatusChange={handleStatusFilterChange}
        isWeekClosed={isClosed}
        progressLocked={isDraft}
        onEdit={handleOpenEdit}
        onDelete={handleOpenDelete}
        onEditNotes={handleOpenNotes}
        onMoveToBacklog={setMovingGoal}
        onAddNew={handleOpenCreate}
        onProgressChange={handleProgressChange}
      />

      {/* Modal de Criação / Edição */}
      <GoalFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingGoal(null);
        }}
        weekId={week.id}
        goal={editingGoal}
        categories={categories}
        isWeekDraft={week.status === 'DRAFT'}
        onSuccess={handleFormSuccess}
      />

      {/* Modal de Anotações / Contexto */}
      <GoalNotesModal
        isOpen={Boolean(notesGoal)}
        onClose={() => setNotesGoal(null)}
        goal={notesGoal}
        onSuccess={handleNotesSuccess}
      />

      {/* Modal de mover para o backlog */}
      <MoveToBacklogModal
        isOpen={Boolean(movingGoal)}
        onClose={() => setMovingGoal(null)}
        goal={movingGoal}
        weekStatus={week.status}
        onSuccess={handleMoveToBacklogSuccess}
      />

      {/* Modal de Exclusão */}
      <DeleteGoalModal
        isOpen={Boolean(deletingGoal)}
        onClose={() => setDeletingGoal(null)}
        goal={deletingGoal}
        onSuccess={handleDeleteSuccess}
      />

      {/* Modal de Fechamento */}
      <CloseWeekModal
        isOpen={isCloseModalOpen}
        onClose={() => setIsCloseModalOpen(false)}
        week={week}
        onSuccess={handleCloseWeekSuccess}
      />

      {/* Modais de ciclo de vida da semana */}
      <ActivateWeekModal
        isOpen={isActivateModalOpen}
        onClose={() => setIsActivateModalOpen(false)}
        week={week}
        onSuccess={handleActivateSuccess}
      />
      <DeleteWeekModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        week={week}
        onSuccess={handleDeleteWeekSuccess}
      />

      {/* Modal de Importação da Semana Anterior */}
      <ImportPreviousGoalsModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        weekId={week.id}
        onSuccess={handleImportSuccess}
      />
    </div>
  );
}
