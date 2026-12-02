'use client';

import React from 'react';
import { GoalProgressControl } from './GoalProgressControl';
import { GoalPriorityBadge } from './GoalPriorityBadge';
import { groupGoals, isGoalPostponed, type GoalSortMode } from '../../lib/goal-utils';
import type { Goal, GoalPriority } from '../../types/goal';

interface GoalQuickListProps {
  goals: Goal[];
  isWeekClosed: boolean;
  onProgressChange: (goalId: string, newValue: number) => Promise<void>;
  onEditNotes?: (goal: Goal) => void;
  onMoveToBacklog?: (goal: Goal) => void;
  /** Agrupamento das metas: por prioridade (padrão) ou pela ordem das categorias. */
  sortBy?: GoalSortMode;
}

const PRIORITY_DOT: Record<GoalPriority, string> = {
  HIGH: 'bg-red-500',
  MEDIUM: 'bg-amber-500',
  LOW: 'bg-slate-400',
};

/**
 * Lista compacta de metas agrupadas por prioridade ou categoria, pensada para o registro rápido de progresso diário.
 */
export function GoalQuickList({
  goals,
  isWeekClosed,
  onProgressChange,
  onEditNotes,
  onMoveToBacklog,
  sortBy = 'priority',
}: GoalQuickListProps) {
  return (
    <div className="space-y-4">
      {groupGoals(goals, sortBy).map((group) => {
        const done = group.goals.filter((g) => g.status === 'COMPLETED').length;
        return (
          <section
            key={group.id}
            aria-label={group.name}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-2 dark:border-slate-800 dark:bg-slate-800/40">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                {sortBy === 'priority' && (
                  <span
                    className={`h-2 w-2 rounded-full ${PRIORITY_DOT[group.goals[0].priority]}`}
                    aria-hidden="true"
                  />
                )}
                {group.name}
              </h3>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {done} de {group.goals.length} concluídas
              </span>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {group.goals.map((goal) => (
                <GoalQuickRow
                  key={goal.id}
                  goal={goal}
                  sortBy={sortBy}
                  isWeekClosed={isWeekClosed}
                  onProgressChange={onProgressChange}
                  onEditNotes={onEditNotes}
                  onMoveToBacklog={onMoveToBacklog}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function GoalQuickRow({
  goal,
  sortBy,
  isWeekClosed,
  onProgressChange,
  onEditNotes,
  onMoveToBacklog,
}: {
  goal: Goal;
  sortBy: GoalSortMode;
  isWeekClosed: boolean;
  onProgressChange: (goalId: string, newValue: number) => Promise<void>;
  onEditNotes?: (goal: Goal) => void;
  onMoveToBacklog?: (goal: Goal) => void;
}) {
  const isPostponed = isGoalPostponed(goal);
  const percentage = goal.targetValue > 0 ? Math.round((goal.currentValue / goal.targetValue) * 100) : 0;
  const width = Math.min(100, Math.max(0, percentage));
  const isCompleted = goal.status === 'COMPLETED';
  const hasNotes = Boolean(goal.notes && goal.notes.trim());

  return (
    <li className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className={`truncate text-sm font-semibold ${
              isCompleted || isPostponed
                ? 'text-slate-500 dark:text-slate-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
            title={goal.description ?? undefined}
          >
            {goal.title}
          </span>
          {sortBy === 'category' && goal.priority === 'HIGH' && (
            <GoalPriorityBadge priority={goal.priority} size="sm" />
          )}
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          {goal.type === 'QUANTITY' && !isPostponed && (
            <div className="h-1.5 w-full max-w-48 rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isCompleted ? 'bg-emerald-500' : 'bg-indigo-500'
                }`}
                style={{ width: `${width}%` }}
              />
            </div>
          )}
          <span className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
            {isPostponed
              ? 'No backlog · conta como não realizada'
              : goal.type === 'QUANTITY'
              ? `${goal.currentValue} de ${goal.targetValue}`
              : isCompleted
              ? 'Realizada'
              : 'A fazer'}
          </span>
          {sortBy === 'priority' && goal.category && (
            <span className="truncate text-xs text-slate-400 dark:text-slate-500">· {goal.category.name}</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {!isPostponed && (
          <GoalProgressControl goal={goal} isWeekClosed={isWeekClosed} onProgressChange={onProgressChange} />
        )}
        {onMoveToBacklog && !isPostponed && !isWeekClosed && (
          <button
            type="button"
            onClick={() => onMoveToBacklog(goal)}
            title="Mover para o backlog"
            aria-label="Mover para o backlog"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M4 12h11m-4.5-4.5L15 12l-4.5 4.5M20 5v14" />
            </svg>
          </button>
        )}
        {onEditNotes && (
          <button
            type="button"
            onClick={() => onEditNotes(goal)}
            title={hasNotes ? 'Ver contexto' : 'Adicionar contexto'}
            aria-label={hasNotes ? 'Ver contexto' : 'Adicionar contexto'}
            className={`ml-auto inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors sm:ml-0 ${
              hasNotes
                ? 'bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M7 8h10M7 12h6m-9 8 3.5-3H18a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v14z" />
            </svg>
          </button>
        )}
      </div>
    </li>
  );
}
