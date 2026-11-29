import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { WeekHud } from './WeekHud';
import { getWeekTimeline } from '../../lib/week-progress';

describe('WeekHud', () => {
  const timeline = getWeekTimeline('2026-11-23', '2026-11-29', new Date(2026, 10, 28, 12));

  it('deve exibir progresso, ritmo esperado, dias restantes e contagens', () => {
    const html = renderToString(
      <WeekHud
        progressRate={20.83}
        completedGoals={1}
        totalGoals={6}
        inProgressGoals={1}
        pendingGoals={4}
        timeline={timeline}
      />
    );

    expect(html).toContain('21%');
    expect(html).toContain('Atrás do ritmo');
    expect(html).toContain('Esperado para hoje: <!-- -->86%');
    expect(html).toContain('Hoje é sábado · falta 1 dia');
    expect(html).toContain('aria-current="date"');
    expect(html).toContain('Sem progresso');
  });

  it('deve indicar que está no ritmo quando o progresso acompanha o esperado', () => {
    const html = renderToString(
      <WeekHud
        progressRate={82}
        completedGoals={4}
        totalGoals={6}
        inProgressGoals={2}
        pendingGoals={0}
        timeline={timeline}
      />
    );

    expect(html).toContain('No ritmo');
  });

  it('não deve exibir ritmo quando não há metas', () => {
    const html = renderToString(
      <WeekHud
        progressRate={0}
        completedGoals={0}
        totalGoals={0}
        inProgressGoals={0}
        pendingGoals={0}
        timeline={timeline}
      />
    );

    expect(html).not.toContain('Atrás do ritmo');
    expect(html).not.toContain('Esperado para hoje');
  });
});
