import { describe, expect, it } from 'vitest';
import { getPaceStatus, getWeekTimeline } from './week-progress';

describe('getWeekTimeline', () => {
  const start = '2026-11-23T00:00:00.000Z';
  const end = '2026-11-29T00:00:00.000Z';

  it('deve calcular dias decorridos, restantes e ritmo esperado no meio da semana', () => {
    const t = getWeekTimeline(start, end, new Date(2026, 10, 28, 22, 0)); // sábado à noite

    expect(t.totalDays).toBe(7);
    expect(t.elapsedDays).toBe(6);
    expect(t.daysRemaining).toBe(1);
    expect(t.expectedRate).toBe(86);
    expect(t.todayName).toBe('sábado');
    expect(t.notStarted).toBe(false);
    expect(t.isOver).toBe(false);
    expect(t.days.map((d) => d.label)).toEqual(['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']);
    expect(t.days.map((d) => d.state)).toEqual([
      'past', 'past', 'past', 'past', 'past', 'today', 'future',
    ]);
  });

  it('deve tratar o primeiro e o último dia', () => {
    expect(getWeekTimeline(start, end, new Date(2026, 10, 23, 8)).elapsedDays).toBe(1);
    const last = getWeekTimeline(start, end, new Date(2026, 10, 29, 23, 59));
    expect(last.elapsedDays).toBe(7);
    expect(last.daysRemaining).toBe(0);
    expect(last.expectedRate).toBe(100);
  });

  it('deve limitar valores antes do início e depois do fim', () => {
    const before = getWeekTimeline(start, end, new Date(2026, 10, 20));
    expect(before.notStarted).toBe(true);
    expect(before.elapsedDays).toBe(0);
    expect(before.expectedRate).toBe(0);
    expect(before.days.every((d) => d.state === 'future')).toBe(true);

    const after = getWeekTimeline(start, end, new Date(2026, 11, 5));
    expect(after.isOver).toBe(true);
    expect(after.elapsedDays).toBe(7);
    expect(after.daysRemaining).toBe(0);
  });
});

describe('getPaceStatus', () => {
  it('deve classificar com tolerância de 10 pontos', () => {
    expect(getPaceStatus(21, 86)).toBe('behind');
    expect(getPaceStatus(80, 86)).toBe('on-track');
    expect(getPaceStatus(96, 86)).toBe('ahead');
  });

  it('não deve acusar atraso nos dois primeiros dias da semana', () => {
    expect(getPaceStatus(0, 29, 2)).toBe('starting');
    expect(getPaceStatus(0, 14, 1)).toBe('starting');
    expect(getPaceStatus(40, 29, 2)).toBe('ahead');
    expect(getPaceStatus(0, 43, 3)).toBe('behind');
  });
});
