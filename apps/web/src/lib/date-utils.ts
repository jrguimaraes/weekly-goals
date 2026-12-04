/**
 * Utilitários puros para manipulação e formatação de datas sem dependências externas.
 */

export function parseIsoDateOnly(dateStr: string): { year: number; month: number; day: number } {
  const cleanStr = dateStr.slice(0, 10);
  const [yearStr, monthStr, dayStr] = cleanStr.split('-');
  return {
    year: parseInt(yearStr, 10),
    month: parseInt(monthStr, 10),
    day: parseInt(dayStr, 10),
  };
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const { year, month, day } = parseIsoDateOnly(dateStr);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(day)}/${pad(month)}/${year}`;
}

export function formatDateRange(startStr: string, endStr: string): string {
  return `${formatDate(startStr)} a ${formatDate(endStr)}`;
}

export function formatReportFileName(startStr: string, endStr: string): string {
  if (!startStr || !endStr) return 'wg-relatorio';
  const start = parseIsoDateOnly(startStr);
  const end = parseIsoDateOnly(endStr);
  const pad = (n: number) => String(n).padStart(2, '0');

  const startPart = `${pad(start.day)}/${pad(start.month)}`;
  const endPart = `${pad(end.day)}/${pad(end.month)}`;

  if (start.year !== end.year) {
    return `wg-${startPart}/${start.year}-${endPart}/${end.year}`;
  }
  return `wg-${startPart}-${endPart}-${end.year}`;
}

export function calculateEndDate(startDateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDateStr)) {
    return '';
  }

  const { year, month, day } = parseIsoDateOnly(startDateStr);
  // Usa Date UTC para evitar divergência de timezone de verão/inverno
  const startUtc = new Date(Date.UTC(year, month - 1, day));
  const endUtc = new Date(startUtc.getTime() + 6 * 24 * 60 * 60 * 1000);

  const endYear = endUtc.getUTCFullYear();
  const endMonth = String(endUtc.getUTCMonth() + 1).padStart(2, '0');
  const endDay = String(endUtc.getUTCDate()).padStart(2, '0');

  return `${endYear}-${endMonth}-${endDay}`;
}

export function getSuggestedStartDate(fromDate: Date = new Date()): string {
  const dayOfWeek = fromDate.getDay(); // 0 = Domingo, 1 = Segunda, ...
  const diffToMonday = dayOfWeek === 1 ? 0 : dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
  const targetDate = new Date(fromDate.getTime() + diffToMonday * 24 * 60 * 60 * 1000);

  const year = targetDate.getFullYear();
  const month = String(targetDate.getMonth() + 1).padStart(2, '0');
  const day = String(targetDate.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function formatRelativeUpdatedAt(
  dateStr: string,
  createdAtStr?: string,
  baseDate: Date = new Date(),
): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';

  if (createdAtStr) {
    const createdDate = new Date(createdAtStr);
    if (!isNaN(createdDate.getTime())) {
      // Se updatedAt for praticamente idêntico a createdAt (diferença <= 1s), nunca houve atualização
      if (Math.abs(date.getTime() - createdDate.getTime()) <= 1000) {
        return 'sem atualizações';
      }
    }
  }

  const currentStartOfDay = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
  ).getTime();

  const targetStartOfDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();

  const diffMs = currentStartOfDay - targetStartOfDay;
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return 'atualizado hoje';
  }
  if (diffDays === 1) {
    return 'atualizado ontem';
  }
  return `atualizado há ${diffDays} dias`;
}


/**
 * Converte uma data para o formato AAAA-MM-DD usando o fuso horário local.
 */
export function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Indica se o período terminado em `endStr` (AAAA-MM-DD ou ISO) já passou em relação a `today`.
 */
export function isPeriodOver(endStr: string, today: Date = new Date()): boolean {
  if (!endStr) return false;
  return endStr.slice(0, 10) < toLocalIsoDate(today);
}

/**
 * Aviso exibido quando o período da semana ativa já terminou: a API a fecha
 * automaticamente ao fim do dia seguinte ao último dia da semana.
 */
export function getAutoCloseNotice(endStr: string): string {
  const [year, month, day] = endStr.slice(0, 10).split('-').map(Number);
  const closeDay = new Date(Date.UTC(year, month - 1, day + 1));
  const label = formatDate(closeDay.toISOString().slice(0, 10));
  return `O período desta semana terminou. Registre o que faltou: ela será fechada automaticamente ao fim do dia ${label}.`;
}
