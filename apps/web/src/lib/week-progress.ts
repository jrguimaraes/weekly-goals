import { parseIsoDateOnly } from './date-utils';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export type PaceStatus = 'starting' | 'ahead' | 'on-track' | 'behind';

/** Dias iniciais da semana em que ficar abaixo do esperado ainda não é tratado como atraso. */
const GRACE_DAYS = 2;

export interface WeekTimeline {
  /** Quantidade de dias do período (normalmente 7). */
  totalDays: number;
  /** Dias já iniciados, incluindo hoje (0 antes do início, totalDays após o fim). */
  elapsedDays: number;
  /** Dias inteiros restantes depois de hoje. */
  daysRemaining: number;
  /** Percentual do período já iniciado (0 a 100). */
  expectedRate: number;
  /** Nome do dia da semana de hoje (ex.: "sábado"). */
  todayName: string;
  notStarted: boolean;
  isOver: boolean;
  /** Estado de cada dia do período, para a régua de dias. */
  days: { label: string; state: 'past' | 'today' | 'future' }[];
}

function toUtcDayNumber(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
}

/**
 * Calcula a posição de `today` dentro do período da semana, em dias de calendário locais.
 */
export function getWeekTimeline(
  startStr: string,
  endStr: string,
  today: Date = new Date(),
): WeekTimeline {
  const start = parseIsoDateOnly(startStr);
  const end = parseIsoDateOnly(endStr);
  const startDay = toUtcDayNumber(start.year, start.month, start.day);
  const endDay = toUtcDayNumber(end.year, end.month, end.day);
  const todayDay = toUtcDayNumber(today.getFullYear(), today.getMonth() + 1, today.getDate());

  const totalDays = Math.max(1, endDay - startDay + 1);
  const elapsedDays = Math.min(totalDays, Math.max(0, todayDay - startDay + 1));
  const daysRemaining = Math.max(0, Math.min(totalDays, endDay - todayDay));

  const days = Array.from({ length: totalDays }, (_, i) => {
    const dayNumber = startDay + i;
    const weekday = new Date(dayNumber * DAY_MS).getUTCDay();
    const state: 'past' | 'today' | 'future' =
      dayNumber < todayDay ? 'past' : dayNumber === todayDay ? 'today' : 'future';
    return { label: WEEKDAY_NAMES[weekday].slice(0, 3), state };
  });

  return {
    totalDays,
    elapsedDays,
    daysRemaining,
    expectedRate: Math.round((elapsedDays / totalDays) * 100),
    todayName: WEEKDAY_NAMES[today.getDay()],
    notStarted: todayDay < startDay,
    isOver: todayDay > endDay,
    days,
  };
}

/**
 * Compara o progresso real com o esperado para o dia (tolerância de 10 pontos percentuais).
 * Nos primeiros dias da semana (`elapsedDays` <= 2) quem ainda não alcançou o esperado fica como
 * "começando", sem alerta de atraso.
 */
export function getPaceStatus(
  progressRate: number,
  expectedRate: number,
  elapsedDays: number = Number.POSITIVE_INFINITY,
): PaceStatus {
  const diff = progressRate - expectedRate;
  if (diff >= 10) return 'ahead';
  if (elapsedDays <= GRACE_DAYS && diff < 0) return 'starting';
  if (diff <= -10) return 'behind';
  return 'on-track';
}
