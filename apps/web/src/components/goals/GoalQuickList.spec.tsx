import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { GoalQuickList } from './GoalQuickList';
import type { Goal } from '../../types/goal';
import type { Category } from '../../types/category';

const category = (id: string, name: string): Category => ({
  id,
  name,
  description: null,
  position: 0,
  isActive: true,
  createdAt: '2026-09-01T00:00:00Z',
  updatedAt: '2026-09-01T00:00:00Z',
});

const baseGoal: Omit<Goal, 'id' | 'title' | 'categoryId' | 'category'> = {
  weekId: 'w-1',
  description: null,
  type: 'BINARY',
  priority: 'MEDIUM',
  targetValue: 1,
  currentValue: 0,
  status: 'PENDING',
  completedAt: null,
  createdAt: '2026-09-07T00:00:00Z',
  updatedAt: '2026-09-07T00:00:00Z',
};

describe('GoalQuickList', () => {
  const saude = category('c-2', 'Saúde');
  const estudos = category('c-1', 'Estudos');

  const goals: Goal[] = [
    { ...baseGoal, id: 'g-1', title: 'Correr', categoryId: 'c-2', category: saude, type: 'QUANTITY', targetValue: 4, currentValue: 1, status: 'IN_PROGRESS', priority: 'HIGH' },
    { ...baseGoal, id: 'g-2', title: 'Ler artigo', categoryId: 'c-1', category: estudos },
    { ...baseGoal, id: 'g-3', title: 'Meditar', categoryId: 'c-2', category: saude, currentValue: 1, status: 'COMPLETED' },
  ];

  it('deve agrupar metas por categoria em ordem alfabética com resumo de progresso', () => {
    const html = renderToString(
      <GoalQuickList goals={goals} isWeekClosed={false} onProgressChange={vi.fn()} onEditNotes={vi.fn()} />
    );

    expect(html.indexOf('Estudos')).toBeLessThan(html.indexOf('Saúde'));
    expect(html).toContain('1 de 4');
    expect(html).toContain('Realizada');
    expect(html).toContain('A fazer');
    expect(html).toContain('Alta');
    expect(html).toContain('aria-label="Adicionar contexto"');
  });

  it('não deve exibir botão de contexto quando onEditNotes não for informado', () => {
    const html = renderToString(
      <GoalQuickList goals={goals} isWeekClosed={false} onProgressChange={vi.fn()} />
    );

    expect(html).not.toContain('Adicionar contexto');
  });
});
