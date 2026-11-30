import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { DeleteRecurringGoalModal } from './DeleteRecurringGoalModal';
import type { RecurringGoal } from '../../types/recurring-goal';

describe('DeleteRecurringGoalModal', () => {
  const recurringGoal = {
    id: 'rec-1',
    categoryId: 'cat-1',
    title: 'Meditar',
    description: null,
    type: 'BINARY',
    priority: 'MEDIUM',
    targetValue: 1,
    active: true,
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
  } as RecurringGoal;

  it('não deve renderizar sem meta recorrente selecionada', () => {
    const html = renderToString(
      <DeleteRecurringGoalModal isOpen onClose={vi.fn()} recurringGoal={null} onSuccess={vi.fn()} />
    );
    expect(html).toBe('');
  });

  it('deve explicar que metas já criadas nas semanas não são alteradas', () => {
    const html = renderToString(
      <DeleteRecurringGoalModal isOpen onClose={vi.fn()} recurringGoal={recurringGoal} onSuccess={vi.fn()} />
    );

    expect(html).toContain('Excluir meta recorrente');
    expect(html).toContain('Meditar');
    expect(html).toContain('As metas já criadas nas semanas e os');
    expect(html).toContain('Esta ação não pode ser desfeita.');
  });
});
