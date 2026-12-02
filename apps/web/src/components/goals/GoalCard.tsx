'use client';

import React from 'react';
import { GoalPriorityBadge } from './GoalPriorityBadge';
import { GoalProgressControl } from './GoalProgressControl';
import { formatRelativeUpdatedAt } from '../../lib/date-utils';
import { isGoalPostponed } from '../../lib/goal-utils';
import type { Goal } from '../../types/goal';

interface GoalCardProps {
  goal: Goal;
  isWeekClosed: boolean;
  /** Bloqueia apenas o registro de progresso (ex.: semana ainda em planejamento). */
  progressLocked?: boolean;
  onEdit?: (goal: Goal) => void;
  onDelete?: (goal: Goal) => void;
  onEditNotes?: (goal: Goal) => void;
  onMoveToBacklog?: (goal: Goal) => void;
  onProgressChange?: (goalId: string, newValue: number) => Promise<void>;
}

export function GoalCard({
  goal,
  isWeekClosed,
  progressLocked = false,
  onEdit,
  onDelete,
  onEditNotes,
  onMoveToBacklog,
  onProgressChange,
}: GoalCardProps) {
  const isPostponed = isGoalPostponed(goal);
  const isExceeded = goal.type === 'QUANTITY' && goal.currentValue > goal.targetValue;
  const extraValue = isExceeded ? goal.currentValue - goal.targetValue : 0;
  const percentage =
    goal.targetValue > 0
      ? Math.round((goal.currentValue / goal.targetValue) * 100)
      : 0;
  const barWidth = Math.min(100, Math.max(0, percentage));
  const hasNotes = Boolean(goal.notes && goal.notes.trim().length > 0);

  return (
    <div
      className={`flex flex-col justify-between rounded-xl border p-4 shadow-xs transition-all hover:shadow-md h-full ${
        isPostponed
          ? 'border-dashed border-slate-300 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-900/50'
          : isExceeded
          ? 'border-emerald-300 bg-linear-to-b from-emerald-50/50 via-white to-white ring-1 ring-emerald-400/40 hover:border-emerald-400 dark:border-emerald-700/70 dark:from-emerald-950/25 dark:via-slate-900 dark:to-slate-900 dark:hover:border-emerald-600'
          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
      }`}
    >
      <div className="space-y-3">
        {/* Badges */}
        <div className="flex flex-wrap items-center gap-1.5">
          {goal.category && (
            <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60">
              {goal.category.name}
            </span>
          )}
          <GoalPriorityBadge priority={goal.priority} size="sm" />
          {isPostponed && (
            <span className="inline-flex items-center rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300">
              No backlog
            </span>
          )}
          {isExceeded && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-3 w-3 text-emerald-600 dark:text-emerald-400"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              Superada {`(+${extraValue})`}
            </span>
          )}
        </div>

        {/* Título e Descrição */}
        <div className="space-y-1.5">
          <h3
            className={`text-sm sm:text-base font-semibold leading-snug ${
              isPostponed ? 'text-slate-500 dark:text-slate-400' : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {goal.title}
          </h3>

          {goal.description && (
            <p className="text-xs text-slate-500 leading-relaxed dark:text-slate-400">
              {goal.description}
            </p>
          )}
        </div>

        {/* Progresso e Alvo */}
        {isPostponed ? (
          <p className="pt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Movida para o backlog. Conta como não realizada nesta semana.
          </p>
        ) : (
        <div className="pt-1">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-1.5">
            <span className="truncate pr-2">
              {goal.type === 'BINARY' ? (
                <strong className="text-slate-800 dark:text-slate-200 font-semibold">
                  {goal.status === 'COMPLETED' ? 'Realizada' : 'A fazer'}
                </strong>
              ) : (
                <>
                  Progresso:{' '}
                  <strong
                    className={`font-semibold ${
                      isExceeded
                        ? 'text-emerald-700 dark:text-emerald-300 font-bold'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {goal.currentValue}
                  </strong>{' '}
                  de{' '}
                  <strong className="text-slate-800 dark:text-slate-200 font-semibold">
                    {goal.targetValue}
                  </strong>
                  {isExceeded && (
                    <span className="ml-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {`(+${extraValue})`}
                    </span>
                  )}
                </>
              )}
            </span>
            <span
              className={`font-semibold shrink-0 ${
                isExceeded
                  ? 'text-emerald-700 dark:text-emerald-300 font-bold'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              {`${percentage}%`}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full transition-all duration-300 ${
                isExceeded
                  ? 'bg-linear-to-r from-emerald-500 to-teal-400 dark:from-emerald-400 dark:to-teal-300'
                  : goal.status === 'COMPLETED'
                  ? 'bg-emerald-500'
                  : goal.status === 'IN_PROGRESS'
                  ? 'bg-indigo-500'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
              style={{ width: `${barWidth}%` }}
            />
          </div>
        </div>
        )}
      </div>

      {/* Rodapé: Acompanhamento e Ações */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
        {onProgressChange && !isPostponed && (
          <GoalProgressControl
            goal={goal}
            isWeekClosed={isWeekClosed || progressLocked}
            onProgressChange={onProgressChange}
          />
        )}

        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 truncate text-xs text-slate-400 dark:text-slate-500">
            {isWeekClosed
              ? 'Semana fechada (somente leitura)'
              : goal.updatedAt
              ? formatRelativeUpdatedAt(goal.updatedAt, goal.createdAt)
              : ''}
          </span>

          {!isWeekClosed && (onEdit || onDelete || onEditNotes || onMoveToBacklog) ? (
            <div className="flex shrink-0 items-center gap-1">
              {onEditNotes && (
                <IconButton
                  onClick={() => onEditNotes(goal)}
                  label={hasNotes ? 'Ver contexto' : 'Adicionar contexto'}
                  tone={hasNotes ? 'amber' : 'slate'}
                >
                  <path d="M7 8h10M7 12h6m-9 8 3.5-3H18a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v14z" />
                </IconButton>
              )}
              {onMoveToBacklog && !isPostponed && (
                <IconButton onClick={() => onMoveToBacklog(goal)} label="Mover para o backlog" tone="slate">
                  <path d="M4 12h11m-4.5-4.5L15 12l-4.5 4.5M20 5v14" />
                </IconButton>
              )}
              {onEdit && !isPostponed && (
                <IconButton onClick={() => onEdit(goal)} label="Editar" tone="slate">
                  <path d="M16.86 4.49a2.1 2.1 0 1 1 2.97 2.97L8.5 18.8l-4 .7.7-4z" />
                </IconButton>
              )}
              {onDelete && (
                <IconButton onClick={() => onDelete(goal)} label="Excluir" tone="rose">
                  <path d="M4 7h16M10 11v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
                </IconButton>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

const ICON_TONES = {
  slate:
    'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100',
  amber:
    'text-amber-600 bg-amber-50 hover:bg-amber-100 dark:text-amber-300 dark:bg-amber-950/40 dark:hover:bg-amber-900/60',
  rose:
    'text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400',
} as const;

function IconButton({
  onClick,
  label,
  tone,
  children,
}: {
  onClick: () => void;
  label: string;
  tone: keyof typeof ICON_TONES;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${ICON_TONES[tone]}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
        aria-hidden="true"
      >
        {children}
      </svg>
    </button>
  );
}
