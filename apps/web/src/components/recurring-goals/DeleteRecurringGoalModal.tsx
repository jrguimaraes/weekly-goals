'use client';

import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Alert } from '../ui/Alert';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { recurringGoalsService } from '../../services/recurring-goals.service';
import { getApiErrorMessage } from '../../lib/api-client';
import type { RecurringGoal } from '../../types/recurring-goal';

interface DeleteRecurringGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  recurringGoal: RecurringGoal | null;
  onSuccess: (deleted: RecurringGoal) => void;
}

export function DeleteRecurringGoalModal({
  isOpen,
  onClose,
  recurringGoal,
  onSuccess,
}: DeleteRecurringGoalModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!recurringGoal) return null;

  async function handleDelete() {
    if (!recurringGoal) return;
    setIsSubmitting(true);
    setError(null);

    try {
      const deleted = await recurringGoalsService.remove(recurringGoal.id);
      onSuccess(deleted);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Não foi possível excluir a meta recorrente.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Excluir meta recorrente"
      description={recurringGoal.title}
      maxWidth="sm"
    >
      <div className="space-y-4">
        {error && <Alert variant="error" message={error} />}

        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          A meta deixará de ser adicionada às próximas semanas. As metas já criadas nas semanas e os
          relatórios não são alterados. Esta ação não pode ser desfeita.
        </p>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-rose-700 disabled:opacity-50 transition-colors"
          >
            {isSubmitting ? (
              <LoadingSpinner size="sm" label="Excluindo..." className="text-white" />
            ) : (
              'Excluir'
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}
