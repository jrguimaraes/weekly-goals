import { ConflictException } from '@nestjs/common';
import { WeekStatus } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { getAutoCloseDeadline, WeeksAutoCloseService } from './weeks-auto-close.service.js';

const sunday = new Date('2026-12-06T00:00:00.000Z');

function makeService(weeks: Array<{ id: string; endDate: Date }>, env: Record<string, string> = {}) {
  const prisma = {
    week: {
      findMany: vi.fn().mockResolvedValue(
        weeks.map((w) => ({
          ...w,
          startDate: new Date(w.endDate.getTime() - 6 * 86_400_000),
          status: WeekStatus.ACTIVE,
        })),
      ),
    },
  };
  const weeksService = { close: vi.fn().mockResolvedValue({}) };
  const config = { get: vi.fn((key: string) => env[key]) };
  const service = new WeeksAutoCloseService(prisma as never, weeksService as never, config as never);
  return { service, prisma, weeksService, config };
}

describe('getAutoCloseDeadline', () => {
  it('deve vencer ao fim da segunda-feira seguinte, no horário de Brasília', () => {
    expect(getAutoCloseDeadline(sunday, 'America/Sao_Paulo').toISOString()).toBe(
      '2026-12-08T03:00:00.000Z',
    );
  });

  it('deve respeitar o fuso configurado', () => {
    expect(getAutoCloseDeadline(sunday, 'UTC').toISOString()).toBe('2026-12-08T00:00:00.000Z');
  });
});

describe('WeeksAutoCloseService', () => {
  it('não deve fechar a semana durante a segunda-feira de carência', async () => {
    const { service, weeksService } = makeService([{ id: 'w-1', endDate: sunday }]);

    // segunda-feira 07/12, 23:30 em Brasília
    const closed = await service.closeOverdueWeeks(new Date('2026-12-08T02:30:00.000Z'));

    expect(closed).toEqual([]);
    expect(weeksService.close).not.toHaveBeenCalled();
  });

  it('deve fechar a semana ativa após o fim da segunda-feira', async () => {
    const { service, weeksService, prisma } = makeService([{ id: 'w-1', endDate: sunday }]);

    const closed = await service.closeOverdueWeeks(new Date('2026-12-08T03:00:00.000Z'));

    expect(closed).toEqual(['w-1']);
    expect(weeksService.close).toHaveBeenCalledWith('w-1');
    expect(prisma.week.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: WeekStatus.ACTIVE } }),
    );
  });

  it('deve continuar com as demais semanas se uma falhar', async () => {
    const older = new Date('2026-11-29T00:00:00.000Z');
    const { service, weeksService } = makeService([
      { id: 'w-old', endDate: older },
      { id: 'w-1', endDate: sunday },
    ]);
    weeksService.close.mockRejectedValueOnce(new ConflictException('já fechada'));

    const closed = await service.closeOverdueWeeks(new Date('2026-12-10T12:00:00.000Z'));

    expect(closed).toEqual(['w-1']);
    expect(weeksService.close).toHaveBeenCalledTimes(2);
  });

  it('não deve agendar verificações quando desligado', () => {
    const disabled = makeService([], { AUTO_CLOSE_WEEKS: 'false' });
    const inTests = makeService([], { NODE_ENV: 'test' });
    const spy = vi.spyOn(globalThis, 'setInterval');

    disabled.service.onApplicationBootstrap();
    inTests.service.onApplicationBootstrap();

    expect(spy).not.toHaveBeenCalled();
    expect(disabled.prisma.week.findMany).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('deve verificar ao iniciar e agendar verificações periódicas quando ligado', () => {
    const { service, prisma } = makeService([]);
    vi.useFakeTimers();

    service.onApplicationBootstrap();
    expect(prisma.week.findMany).toHaveBeenCalledTimes(1);

    service.onModuleDestroy();
    vi.useRealTimers();
  });
});
