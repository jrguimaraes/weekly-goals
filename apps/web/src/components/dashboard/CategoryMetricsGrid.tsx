import React from 'react';
import { formatPercent } from '../../lib/format';
import type { CategoryMetricsResult } from '../../types/week';

interface CategoryMetricsGridProps {
  categories: CategoryMetricsResult[];
}

/**
 * Lista de medidores por categoria: nome, barra de progresso e percentual alinhados.
 * Categorias sem metas na semana não são exibidas.
 */
export function CategoryMetricsGrid({ categories }: CategoryMetricsGridProps) {
  const withGoals = categories.filter((cat) => cat.totalGoals > 0);

  if (withGoals.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        Nenhuma categoria com metas vinculadas nesta semana.
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white px-4 shadow-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
      {withGoals.map((cat) => {
        const width = Math.min(100, Math.max(0, cat.progressRate));
        return (
          <li
            key={cat.categoryId}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 py-3 sm:grid-cols-[minmax(0,14rem)_1fr_3rem]"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{cat.categoryName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {`${cat.completedGoals} de ${cat.totalGoals} ${
                  cat.totalGoals === 1 ? 'meta concluída' : 'metas concluídas'
                }`}
              </p>
            </div>
            <div
              className="order-last col-span-2 h-2 w-full rounded-full bg-indigo-100 sm:order-none sm:col-span-1 dark:bg-indigo-950/70"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(width)}
              aria-label={`Progresso em ${cat.categoryName}`}
            >
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-500 dark:bg-indigo-400"
                style={{ width: `${width}%` }}
              />
            </div>
            <span className="text-right text-sm font-semibold text-slate-900 dark:text-slate-100">
              {formatPercent(cat.progressRate)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
