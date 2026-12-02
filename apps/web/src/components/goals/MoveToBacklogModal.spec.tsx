import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MoveToBacklogModal } from './MoveToBacklogModal';
import type { Goal } from '../../types/goal';

describe('MoveToBacklogModal', () => {
  const goal = {
    id: 'g-1',
    weekId: 'w-1',
    categoryId: 'c-1',
    title: 'Estudar Rust',
    description: null,
    type: 'BINARY',
    priority: 'MEDIUM',
    targetValue: 1,
    currentValue: 0,
    status: 'PENDING',
    completedAt: null,
    createdAt: '2026-09-07T00:00:00Z',
    updatedAt: '2026-09-07T00:00:00Z',
  } as Goal;

  const render = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '');

  it('não deve renderizar sem meta selecionada', () => {
    expect(
      render(<MoveToBacklogModal isOpen onClose={vi.fn()} goal={null} weekStatus="ACTIVE" onSuccess={vi.fn()} />)
    ).toBe('');
  });

  it('em semana ativa deve avisar que a meta continua na semana como não realizada', () => {
    const html = render(
      <MoveToBacklogModal isOpen onClose={vi.fn()} goal={goal} weekStatus="ACTIVE" onSuccess={vi.fn()} />
    );

    expect(html).toContain('Mover para o backlog');
    expect(html).toContain('Estudar Rust');
    expect(html).toContain('conta como não realizada');
  });

  it('em semana em planejamento deve avisar que a meta sai da semana', () => {
    const html = render(
      <MoveToBacklogModal isOpen onClose={vi.fn()} goal={goal} weekStatus="DRAFT" onSuccess={vi.fn()} />
    );

    expect(html).toContain('A meta sai desta semana');
    expect(html).not.toContain('conta como não realizada');
  });
});
