import React from 'react';
import { formatPercent } from '../../lib/format';
import type { CategoryMetricsResult } from '../../types/week';

interface ReportCategoriesProps {
  categories: CategoryMetricsResult[];
}

/**
 * Desempenho por categoria em lista de medidores: nome, metas concluídas, barra e percentual de progresso.
 * Categorias com todas as metas concluídas recebem destaque em verde com ícone.
 */
export function ReportCategories({ categories }: ReportCategoriesProps) {
  const withGoals = categories.filter((cat) => cat.totalGoals > 0);
  if (withGoals.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="report-categories-title" className="break-inside-avoid page-break-inside-avoid space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="report-categories-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
          Desempenho por categoria
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {withGoals.length} {withGoals.length === 1 ? 'área acompanhada' : 'áreas acompanhadas'}
        </span>
      </div>

      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white px-4 shadow-xs print:shadow-none dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {withGoals.map((cat) => {
          const width = Math.min(100, Math.max(0, cat.progressRate));
          const isComplete = cat.completedGoals === cat.totalGoals;
          return (
            <li
              key={cat.categoryId}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 py-3 sm:grid-cols-[minmax(0,14rem)_1fr_3rem] print:grid-cols-[12rem_1fr_3rem]"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {cat.categoryName}
                  {isComplete && (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                      aria-label="Todas as metas concluídas"
                    >
                      <path d="M5 12l4 4 10-10" />
                    </svg>
                  )}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {`${cat.completedGoals} de ${cat.totalGoals} ${cat.totalGoals === 1 ? 'concluída' : 'concluídas'}`}
                  {' · '}
                  {`conclusão ${formatPercent(cat.completionRate)}`}
                </p>
              </div>
              <div
                className={`order-last col-span-2 h-2 w-full rounded-full sm:order-none sm:col-span-1 print:order-none print:col-span-1 ${
                  isComplete ? 'bg-emerald-100 dark:bg-emerald-950/60' : 'bg-indigo-100 dark:bg-indigo-950/70'
                }`}
                role="meter"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(width)}
                aria-label={`Progresso em ${cat.categoryName}`}
              >
                <div
                  className={`h-full rounded-full ${
                    isComplete ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-400'
                  }`}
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
    </section>
  );
}
