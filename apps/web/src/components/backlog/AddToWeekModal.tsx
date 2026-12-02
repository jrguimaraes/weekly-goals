'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Modal } from '../ui/Modal';
import { Alert } from '../ui/Alert';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { backlogGoalsService } from '../../services/backlog-goals.service';
import { weeksService } from '../../services/weeks.service';
import { getApiErrorMessage } from '../../lib/api-client';
import { formatDateRange } from '../../lib/date-utils';
import type { BacklogGoal } from '../../types/backlog-goal';
import type { Goal } from '../../types/goal';
import type { Week } from '../../types/week';

interface AddToWeekModalProps {
  isOpen: boolean;
  onClose: () => void;
  backlogGoal: BacklogGoal | null;
  onSuccess: (goal: Goal, week: Week) => void;
}

const STATUS_LABEL: Record<string, string> = { ACTIVE: 'Ativa', DRAFT: 'Em planejamento' };

function AddToWeekContent({
  backlogGoal,
  onClose,
  onSuccess,
}: {
  backlogGoal: BacklogGoal;
  onClose: () => void;
  onSuccess: (goal: Goal, week: Week) => void;
}) {
  const [weeks, setWeeks] = useState<Week[] | null>(null);
  const [weekId, setWeekId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadWeeks() {
      try {
        const all = await weeksService.list();
        if (!isMounted) return;
        const open = all
          .filter((w) => w.status === 'ACTIVE' || w.status === 'DRAFT')
          .sort((a, b) => a.startDate.localeCompare(b.startDate));
        setWeeks(open);
        const active = open.find((w) => w.status === 'ACTIVE');
        setWeekId((active ?? open[0])?.id ?? '');
      } catch (err) {
        if (isMounted) {
          setWeeks([]);
          setError(getApiErrorMessage(err, 'Não foi possível carregar as semanas.'));
        }
      }
    }

    loadWeeks();
    return () => {
      isMounted = false;
    };
  }, []);

  async function handleConfirm() {
    const week = weeks?.find((w) => w.id === weekId);
    if (!week) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const goal = await backlogGoalsService.addToWeek(backlogGoal.id, week.id);
      onSuccess(goal, week);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Não foi possível adicionar a meta à semana.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {error && <Alert variant="error" message={error} />}

      {weeks === null ? (
        <div className="flex justify-center py-6">
          <LoadingSpinner size="md" />
        </div>
      ) : weeks.length === 0 ? (
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Não há semana ativa nem em planejamento. Crie uma semana em{' '}
          <Link href="/weeks" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            Semanas
          </Link>{' '}
          para receber esta meta.
        </p>
      ) : (
        <>
          <div>
            <label htmlFor="backlog-week" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Semana
            </label>
            <select
              id="backlog-week"
              value={weekId}
              onChange={(e) => setWeekId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {weeks.map((w) => (
                <option key={w.id} value={w.id}>
                  {formatDateRange(w.startDate, w.endDate)} · {STATUS_LABEL[w.status]}
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            A meta é criada na semana escolhida e deixa de aparecer no backlog.
          </p>
        </>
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
          disabled={isSubmitting || !weekId}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-50"
        >
          {isSubmitting ? (
            <LoadingSpinner size="sm" label="Adicionando..." className="text-white" />
          ) : (
            'Adicionar à semana'
          )}
        </button>
      </div>
    </div>
  );
}

export function AddToWeekModal({ isOpen, onClose, backlogGoal, onSuccess }: AddToWeekModalProps) {
  if (!backlogGoal) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Adicionar à semana" description={backlogGoal.title} maxWidth="sm">
      {isOpen && <AddToWeekContent backlogGoal={backlogGoal} onClose={onClose} onSuccess={onSuccess} />}
    </Modal>
  );
}
