import { describe, expect, it } from 'vitest';
import { formatPercent } from './format';

describe('formatPercent', () => {
  it('deve arredondar para inteiro no padrão pt-BR', () => {
    expect(formatPercent(16.67)).toBe('17%');
    expect(formatPercent(20.83)).toBe('21%');
    expect(formatPercent(12.5)).toBe('13%');
    expect(formatPercent(100)).toBe('100%');
    expect(formatPercent(0)).toBe('0%');
  });

  it('deve tratar valores ausentes como 0%', () => {
    expect(formatPercent(undefined)).toBe('0%');
    expect(formatPercent(null)).toBe('0%');
    expect(formatPercent(Number.NaN)).toBe('0%');
  });
});
