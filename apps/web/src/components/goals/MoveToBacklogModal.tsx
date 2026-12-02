'use client';

import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Alert } from '../ui/Alert';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { goalsService } from '../../services/goals.service';
import { getApiErrorMessage } from '../../lib/api-client';
import type { BacklogGoal } from '../../types/backlog-goal';
import type { Goal } from '../../types/goal';
import type { WeekStatus } from '../../types/week';

interface MoveToBacklogModalProps {
  isOpen: boolean;
  onClose: () => void;
  goal: Goal | null;
  weekStatus: WeekStatus;
  onSuccess: (backlogGoal: BacklogGoal, goal: Goal) => void;
}

export function MoveToBacklogModal({ isOpen, onClose, goal, weekStatus, onSuccess }: MoveToBacklogModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!goal) return null;

  async function handleConfirm() {
    if (!goal) return;
    setIsSubmitting(true);
    setError(null);

    try {
      const backlogGoal = await goalsService.moveToBacklog(goal.id);
      onSuccess(backlogGoal, goal);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Não foi possível mover a meta para o backlog.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Mover para o backlog" description={goal.title} maxWidth="sm">
      <div className="space-y-4">
        {error && <Alert variant="error" message={error} />}

        {weekStatus === 'ACTIVE' ? (
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            A meta continua nesta semana, marcada como movida para o backlog, e conta como não realizada no
            progresso e no relatório. A ideia fica guardada no backlog para você retomar quando quiser.
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            A meta sai desta semana e fica guardada no backlog para você adicionar de novo quando quiser.
          </p>
        )}

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-50"
          >
            {isSubmitting ? (
              <LoadingSpinner size="sm" label="Movendo..." className="text-white" />
            ) : (
              'Mover para o backlog'
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}
