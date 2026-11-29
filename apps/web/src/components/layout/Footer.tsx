import React from 'react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white py-6 print:hidden dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Weekly Goals &mdash; planejamento e acompanhamento semanal de metas
        </p>
      </div>
    </footer>
  );
}
