import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { WeekTrendChart } from './WeekTrendChart';
import { WeekOverviewRow } from './WeekOverviewRow';
import type { WeekStatus, WeekWithMetrics } from '../../types/week';

function week(
  id: string,
  startDate: string,
  endDate: string,
  status: WeekStatus,
  progressRate: number,
  totalGoals = 4,
): WeekWithMetrics {
  return {
    id,
    startDate,
    endDate,
    status,
    closedAt: status === 'CLOSED' ? `${endDate}T23:00:00.000Z` : null,
    createdAt: startDate,
    updatedAt: startDate,
    metrics: { totalGoals, completedGoals: 1, completionRate: 25, progressRate },
  };
}

const today = new Date(2026, 10, 28, 12);

/** Remove os marcadores que o React insere entre trechos de texto no HTML do servidor. */
const render = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '');

describe('WeekTrendChart', () => {
  const weeks = [
    week('w-active', '2026-11-23', '2026-11-29', 'ACTIVE', 20.83),
    week('w-draft', '2026-10-26', '2026-11-01', 'DRAFT', 0),
    week('w-2', '2026-09-14', '2026-09-20', 'CLOSED', 76.67),
    week('w-1', '2026-09-07', '2026-09-13', 'CLOSED', 63.93),
  ];

  it('deve plotar semanas encerradas e a ativa em ordem cronológica, ignorando rascunhos', () => {
    const html = render(<WeekTrendChart weeks={weeks} />);

    expect(html).toContain('Média das semanas encerradas');
    expect(html).toContain('70%');
    expect(html.indexOf('07/09/2026 a 13/09/2026')).toBeLessThan(html.indexOf('14/09/2026 a 20/09/2026'));
    expect(html).toContain('(em andamento)');
    expect(html).not.toContain('26/10/2026');
  });

  it('não deve renderizar nada sem semanas encerradas ou ativa', () => {
    const html = render(<WeekTrendChart weeks={[weeks[1]]} />);
    expect(html).toBe('');
  });
});

describe('WeekOverviewRow', () => {
  it('deve exibir progresso e link de relatório para semana encerrada', () => {
    const html = render(
      <WeekOverviewRow week={week('w-1', '2026-09-07', '2026-09-13', 'CLOSED', 63.93)} today={today} />
    );

    expect(html).toContain('64%');
    expect(html).toContain('1 de 4 concluídas');
    expect(html).toContain('/weeks/w-1/report');
    expect(html).not.toContain('Excluir');
  });

  it('deve marcar rascunho com período encerrado como não utilizado, sem opção de ativar', () => {
    const html = render(
      <WeekOverviewRow
        week={week('w-draft', '2026-10-26', '2026-11-01', 'DRAFT', 0, 8)}
        onActivate={vi.fn()}
        onDelete={vi.fn()}
        today={today}
      />
    );

    expect(html).toContain('Não utilizada');
    expect(html).toContain('8 metas planejadas');
    expect(html).toContain('Excluir');
    expect(html).not.toContain('Ativar');
  });

  it('deve oferecer ativação para rascunho futuro', () => {
    const html = render(
      <WeekOverviewRow
        week={week('w-next', '2026-11-30', '2026-12-06', 'DRAFT', 0, 3)}
        onActivate={vi.fn()}
        onDelete={vi.fn()}
        today={today}
      />
    );

    expect(html).toContain('Ativar');
    expect(html).toContain('Em planejamento');
  });
});
