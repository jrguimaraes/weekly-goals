const percentFormatter = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

/**
 * Formata um percentual (0 a 100+) no padrão brasileiro, arredondado para inteiro.
 * Ex.: 16.67 -> "17%", 12.5 -> "13%".
 */
export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '0%';
  }
  return `${percentFormatter.format(value)}%`;
}
