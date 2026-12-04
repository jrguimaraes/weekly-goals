import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WeekStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { WeeksService } from './weeks.service.js';

export const DEFAULT_APP_TIMEZONE = 'America/Sao_Paulo';
const CHECK_INTERVAL_MS = 60 * 60 * 1000;

/** Diferença (ms) entre o horário local do fuso e o UTC no instante informado. */
function getTimeZoneOffsetMs(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/**
 * Prazo do fechamento automático: fim do dia seguinte ao último dia da semana
 * (semana de segunda a domingo → fim da segunda-feira seguinte), no fuso informado.
 */
export function getAutoCloseDeadline(endDate: Date, timeZone: string): Date {
  const localMidnightAsUtc = Date.UTC(
    endDate.getUTCFullYear(),
    endDate.getUTCMonth(),
    endDate.getUTCDate() + 2,
  );
  const firstGuess = localMidnightAsUtc - getTimeZoneOffsetMs(new Date(localMidnightAsUtc), timeZone);
  return new Date(
    localMidnightAsUtc - getTimeZoneOffsetMs(new Date(firstGuess), timeZone),
  );
}

/**
 * Fecha automaticamente a semana ativa cujo período terminou, ao fim do dia seguinte ao último dia.
 * Não ativa a próxima semana: a ativação continua manual.
 */
@Injectable()
export class WeeksAutoCloseService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(WeeksAutoCloseService.name);
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly weeksService: WeeksService,
    private readonly config: ConfigService,
  ) {}

  private get timeZone(): string {
    return this.config.get<string>('APP_TIMEZONE') || DEFAULT_APP_TIMEZONE;
  }

  private get enabled(): boolean {
    if (this.config.get<string>('NODE_ENV') === 'test') return false;
    return String(this.config.get('AUTO_CLOSE_WEEKS') ?? 'true').toLowerCase() !== 'false';
  }

  onApplicationBootstrap(): void {
    if (!this.enabled) return;
    void this.closeOverdueWeeks();
    this.timer = setInterval(() => void this.closeOverdueWeeks(), CHECK_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  /** Fecha as semanas ativas com prazo vencido. Retorna os ids fechados. */
  async closeOverdueWeeks(now: Date = new Date()): Promise<string[]> {
    if (this.running) return [];
    this.running = true;
    const closed: string[] = [];

    try {
      const activeWeeks = await this.prisma.week.findMany({
        where: { status: WeekStatus.ACTIVE },
        orderBy: { startDate: 'asc' },
      });

      for (const week of activeWeeks) {
        if (now < getAutoCloseDeadline(week.endDate, this.timeZone)) continue;
        try {
          await this.weeksService.close(week.id);
          closed.push(week.id);
          this.logger.log(
            `Semana ${week.startDate.toISOString().slice(0, 10)} a ${week.endDate.toISOString().slice(0, 10)} fechada automaticamente.`,
          );
        } catch (err) {
          this.logger.error(
            `Falha ao fechar automaticamente a semana ${week.id}: ${(err as Error).message}`,
          );
        }
      }
    } catch (err) {
      this.logger.error(`Falha ao verificar semanas a fechar: ${(err as Error).message}`);
    } finally {
      this.running = false;
    }

    return closed;
  }
}
