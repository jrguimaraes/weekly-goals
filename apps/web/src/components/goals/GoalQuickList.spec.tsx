import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { GoalQuickList } from './GoalQuickList';
import type { Goal } from '../../types/goal';
import type { Category } from '../../types/category';

const category = (id: string, name: string, position = 0): Category => ({
  id,
  name,
  description: null,
  position,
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
  const saude = category('c-2', 'Saúde', 0);
  const estudos = category('c-1', 'Estudos', 1);

  const goals: Goal[] = [
    { ...baseGoal, id: 'g-1', title: 'Correr', categoryId: 'c-2', category: saude, type: 'QUANTITY', targetValue: 4, currentValue: 1, status: 'IN_PROGRESS', priority: 'HIGH' },
    { ...baseGoal, id: 'g-2', title: 'Ler artigo', categoryId: 'c-1', category: estudos },
    { ...baseGoal, id: 'g-3', title: 'Meditar', categoryId: 'c-2', category: saude, currentValue: 1, status: 'COMPLETED' },
  ];

  const render = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '');

  it('deve agrupar metas por prioridade por padrão, da mais alta para a mais baixa', () => {
    const html = render(<GoalQuickList goals={goals} isWeekClosed={false} onProgressChange={vi.fn()} />);

    expect(html.indexOf('Alta prioridade')).toBeLessThan(html.indexOf('Média prioridade'));
    expect(html.indexOf('Correr')).toBeLessThan(html.indexOf('Ler artigo'));
    expect(html).toContain('0 de 1 concluídas');
    expect(html).toContain('1 de 2 concluídas');
    expect(html).toContain('· Estudos');
  });

  it('deve agrupar metas por categoria na ordem definida pelo usuário com resumo de progresso', () => {
    const html = render(
      <GoalQuickList goals={goals} sortBy="category" isWeekClosed={false} onProgressChange={vi.fn()} onEditNotes={vi.fn()} />
    );

    expect(html.indexOf('Saúde')).toBeLessThan(html.indexOf('Estudos'));
    expect(html.indexOf('Correr')).toBeLessThan(html.indexOf('Meditar'));
    expect(html).toContain('1 de 2 concluídas');
    expect(html).not.toContain('· Saúde');
    expect(html).toContain('1 de 4');
    expect(html).toContain('Realizada');
    expect(html).toContain('A fazer');
    expect(html).toContain('Alta');
    expect(html).toContain('aria-label="Adicionar contexto"');
  });

  it('deve exibir barra de progresso apenas em metas quantitativas', () => {
    const html = render(<GoalQuickList goals={goals} isWeekClosed={false} onProgressChange={vi.fn()} />);

    expect(html.match(/max-w-48/g)).toHaveLength(1);
  });

  it('não deve exibir botão de contexto quando onEditNotes não for informado', () => {
    const html = renderToString(
      <GoalQuickList goals={goals} isWeekClosed={false} onProgressChange={vi.fn()} />
    );

    expect(html).not.toContain('Adicionar contexto');
  });

  it('deve exibir meta movida para o backlog no fim do grupo, sem controle de progresso', () => {
    const moved: Goal = {
      ...baseGoal,
      id: 'g-moved',
      title: 'Meta adiada',
      categoryId: 'c-2',
      category: saude,
      priority: 'HIGH',
      postponedAt: '2026-09-09T12:00:00Z',
    };
    const html = render(
      <GoalQuickList
        goals={[moved, ...goals]}
        isWeekClosed={false}
        onProgressChange={vi.fn()}
        onMoveToBacklog={vi.fn()}
      />
    );

    expect(html).toContain('No backlog · conta como não realizada');
    expect(html.indexOf('Correr')).toBeLessThan(html.indexOf('Meta adiada'));
    expect(html.match(/aria-label="Mover para o backlog"/g)).toHaveLength(3);
  });
});
