'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { backlogGoalsService } from '../../services/backlog-goals.service';
import { categoriesService } from '../../services/categories.service';
import { BacklogGoalFormModal } from '../../components/backlog/BacklogGoalFormModal';
import { DeleteBacklogGoalModal } from '../../components/backlog/DeleteBacklogGoalModal';
import { AddToWeekModal } from '../../components/backlog/AddToWeekModal';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Alert } from '../../components/ui/Alert';
import { GoalPriorityBadge } from '../../components/goals/GoalPriorityBadge';
import { getApiErrorMessage } from '../../lib/api-client';
import type { BacklogGoal } from '../../types/backlog-goal';
import type { Category } from '../../types/category';

const PRIORITY_WEIGHT = { HIGH: 3, MEDIUM: 2, LOW: 1 } as const;

function sortBacklog(items: BacklogGoal[]): BacklogGoal[] {
  return [...items].sort(
    (a, b) =>
      PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority] ||
      a.createdAt.localeCompare(b.createdAt),
  );
}

export default function BacklogPage() {
  const [items, setItems] = useState<BacklogGoal[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BacklogGoal | null>(null);
  const [deletingItem, setDeletingItem] = useState<BacklogGoal | null>(null);
  const [addingItem, setAddingItem] = useState<BacklogGoal | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [backlog, cats] = await Promise.all([backlogGoalsService.list(), categoriesService.list(true)]);
      setItems(backlog);
      setCategories(cats);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Não foi possível carregar o backlog.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial dos dados da página
    loadData();
  }, [loadData]);

  function openCreate() {
    setEditingItem(null);
    setIsFormOpen(true);
  }

  function openEdit(item: BacklogGoal) {
    setEditingItem(item);
    setIsFormOpen(true);
  }

  const sorted = sortBacklog(items);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Backlog</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Metas que você quer fazer em algum momento, sem semana definida. Adicione à semana quando for hora.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          + Nova meta no backlog
        </button>
      </div>

      {error && <Alert variant="error" message={error} onDismiss={() => setError(null)} />}
      {feedback && <Alert variant="success" message={feedback} onDismiss={() => setFeedback(null)} />}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      ) : sorted.length === 0 ? (
        !error && (
          <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-700">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">O backlog está vazio</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Guarde aqui ideias de metas para depois. Você também pode mover uma meta da semana para cá.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              Guardar primeira meta
            </button>
          </div>
        )
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {sorted.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-4 p-4 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between sm:p-5 dark:hover:bg-slate-800/50"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-slate-900 dark:text-slate-100">{item.title}</span>
                    {item.category && (
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {item.category.name}
                      </span>
                    )}
                    <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {item.type === 'QUANTITY' ? `Meta: ${item.targetValue}` : 'Uma vez'}
                    </span>
                    <GoalPriorityBadge priority={item.priority} size="sm" />
                  </div>
                  {item.description && (
                    <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">{item.description}</p>
                  )}
                  {item.notes && (
                    <p className="line-clamp-2 text-xs italic text-slate-500 dark:text-slate-400">{item.notes}</p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAddingItem(item)}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
                  >
                    Adicionar à semana
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingItem(item)}
                    className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
                  >
                    Excluir
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <BacklogGoalFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        backlogGoal={editingItem}
        categories={categories}
        onSuccess={(saved) => {
          setFeedback(`Meta "${saved.title}" guardada no backlog.`);
          loadData();
        }}
      />

      <DeleteBacklogGoalModal
        isOpen={deletingItem !== null}
        onClose={() => setDeletingItem(null)}
        backlogGoal={deletingItem}
        onSuccess={(deleted) => {
          setItems((prev) => prev.filter((i) => i.id !== deleted.id));
          setFeedback(`Meta "${deleted.title}" excluída do backlog.`);
        }}
      />

      <AddToWeekModal
        isOpen={addingItem !== null}
        onClose={() => setAddingItem(null)}
        backlogGoal={addingItem}
        onSuccess={(goal) => {
          setItems((prev) => prev.filter((i) => i.id !== addingItem?.id));
          setFeedback(`Meta "${goal.title}" adicionada à semana.`);
        }}
      />
    </div>
  );
}
