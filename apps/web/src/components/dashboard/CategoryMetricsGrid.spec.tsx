import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { CategoryMetricsGrid } from './CategoryMetricsGrid';
import type { CategoryMetricsResult } from '../../types/week';

describe('CategoryMetricsGrid', () => {
  const mockCategories: CategoryMetricsResult[] = [
    {
      categoryId: 'cat-1',
      categoryName: 'Saúde & Exercício',
      totalGoals: 2,
      completedGoals: 1,
      completionRate: 50,
      progressRate: 75,
    },
    {
      categoryId: 'cat-2',
      categoryName: 'Estudos',
      totalGoals: 1,
      completedGoals: 1,
      completionRate: 100,
      progressRate: 100,
    },
  ];

  it('deve renderizar uma linha por categoria com contagem de concluídas e percentual de progresso', () => {
    const html = renderToString(<CategoryMetricsGrid categories={mockCategories} />);

    expect(html).toContain('Saúde &amp; Exercício');
    expect(html).toContain('1 de 2 metas concluídas');
    expect(html).toContain('75%');
    expect(html).not.toContain('50%');

    expect(html).toContain('Estudos');
    expect(html).toContain('1 de 1 meta concluída');
    expect(html).toContain('100%');
  });

  it('deve ocultar categorias sem metas na semana', () => {
    const html = renderToString(
      <CategoryMetricsGrid
        categories={[
          ...mockCategories,
          { categoryId: 'cat-3', categoryName: 'Lazer', totalGoals: 0, completedGoals: 0, completionRate: 0, progressRate: 0 },
        ]}
      />
    );

    expect(html).not.toContain('Lazer');
  });

  it('deve renderizar mensagem amigável quando lista de categorias for vazia', () => {
    const html = renderToString(<CategoryMetricsGrid categories={[]} />);

    expect(html).toContain('Nenhuma categoria com metas vinculadas nesta semana.');
  });
});
