import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { AddToWeekModal } from './AddToWeekModal';
import { DeleteBacklogGoalModal } from './DeleteBacklogGoalModal';
import { BacklogGoalFormModal } from './BacklogGoalFormModal';
import type { BacklogGoal } from '../../types/backlog-goal';

describe('Modais do backlog', () => {
  const item = {
    id: 'bl-1',
    categoryId: 'cat-1',
    title: 'Curso de Docker',
    description: null,
    notes: 'Ver trilha',
    type: 'BINARY',
    priority: 'MEDIUM',
    targetValue: 1,
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
  } as BacklogGoal;

  const render = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '');

  it('não devem renderizar sem item selecionado', () => {
    expect(render(<AddToWeekModal isOpen onClose={vi.fn()} backlogGoal={null} onSuccess={vi.fn()} />)).toBe('');
    expect(render(<DeleteBacklogGoalModal isOpen onClose={vi.fn()} backlogGoal={null} onSuccess={vi.fn()} />)).toBe('');
  });

  it('adicionar à semana deve mostrar o título da meta', () => {
    const html = render(<AddToWeekModal isOpen onClose={vi.fn()} backlogGoal={item} onSuccess={vi.fn()} />);

    expect(html).toContain('Adicionar à semana');
    expect(html).toContain('Curso de Docker');
  });

  it('excluir deve confirmar a remoção da ideia do backlog', () => {
    const html = render(<DeleteBacklogGoalModal isOpen onClose={vi.fn()} backlogGoal={item} onSuccess={vi.fn()} />);

    expect(html).toContain('Excluir meta do backlog');
    expect(html).toContain('A ideia será removida do backlog.');
  });

  it('formulário deve ter campo de observações e título adequado', () => {
    const html = render(
      <BacklogGoalFormModal isOpen onClose={vi.fn()} backlogGoal={null} categories={[]} onSuccess={vi.fn()} />
    );

    expect(html).toContain('Nova Meta no Backlog');
    expect(html).toContain('Observações (opcional)');
    expect(html).toContain('Guardar no Backlog');
  });
});
