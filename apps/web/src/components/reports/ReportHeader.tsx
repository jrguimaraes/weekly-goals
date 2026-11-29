'use client';

import React from 'react';
import Link from 'next/link';
import { formatDate, formatDateRange, formatReportFileName } from '../../lib/date-utils';
import type { ReportSnapshot } from '../../types/report';

interface ReportHeaderProps {
  report: ReportSnapshot;
}

export function ReportHeader({ report }: ReportHeaderProps) {
  function handlePrint() {
    if (typeof window !== 'undefined') {
      const fileName = formatReportFileName(report.week.startDate, report.week.endDate);
      const originalTitle =
        typeof document !== 'undefined' && document.title && !document.title.startsWith('wg-')
          ? document.title
          : 'Weekly Goals';
      const wasDark = document.documentElement.classList.contains('dark');
      if (wasDark) {
        document.documentElement.classList.remove('dark');
      }
      document.title = fileName;
      window.print();
      setTimeout(() => {
        document.title = originalTitle;
        if (wasDark) {
          document.documentElement.classList.add('dark');
        }
      }, 500);
    }
  }

  const closedDate = report.week.closedAt
    ? formatDate(report.week.closedAt)
    : formatDate(report.generatedAt);

  const periodRange = formatDateRange(report.week.startDate, report.week.endDate);

  return (
    <div className="space-y-5">
      {/* Ações de tela (ocultadas na impressão) */}
      <div className="flex items-center justify-between print:hidden">
        <Link
          href={`/weeks/${report.week.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors dark:text-slate-400 dark:hover:text-indigo-400"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L6.414 9H17a1 1 0 110 2H6.414l3.293 3.293a1 1 0 010 1.414z"
              clipRule="evenodd"
            />
          </svg>
          Voltar para a Semana
        </Link>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z"
              clipRule="evenodd"
            />
          </svg>
          Imprimir / Salvar PDF
        </button>
      </div>

      {/* Cabeçalho do documento */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Weekly Goals · Retrospectiva semanal
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl print:text-2xl dark:text-slate-50">
            Resumo da Semana
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100">{periodRange}</span>
            <span className="mx-1.5 text-slate-400" aria-hidden="true">·</span>
            {`Semana encerrada em ${closedDate}`}
          </p>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 sm:self-auto dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3.5 w-3.5"
            aria-hidden="true"
          >
            <rect x="5" y="11" width="14" height="9" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          Semana Fechada
        </span>
      </div>
    </div>
  );
}
