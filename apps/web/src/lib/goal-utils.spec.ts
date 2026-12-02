import { describe, it, expect } from 'vitest';
import { groupGoals, isGoalPostponed, sortGoalsByCategory, sortGoalsByPriority } from './goal-utils';
import type { Goal } from '../types/goal';

describe('goal-utils', () => {
  describe('sortGoalsByPriority', () => {
    it('deve ordenar metas por prioridade decrescente (HIGH > MEDIUM > LOW)', () => {
      const goals: Goal[] = [
        {
          id: 'g-1',
          weekId: 'w-1',
          categoryId: 'c-1',
          title: 'Meta Baixa',
          description: null,
          type: 'BINARY',
          priority: 'LOW',
          targetValue: 1,
          currentValue: 0,
          status: 'PENDING',
          completedAt: null,
          createdAt: '2026-09-08T01:00:00Z',
          updatedAt: '2026-09-08T01:00:00Z',
        },
        {
          id: 'g-2',
          weekId: 'w-1',
          categoryId: 'c-1',
          title: 'Meta Alta',
          description: null,
          type: 'BINARY',
          priority: 'HIGH',
          targetValue: 1,
          currentValue: 0,
          status: 'PENDING',
          completedAt: null,
          createdAt: '2026-09-08T02:00:00Z',
          updatedAt: '2026-09-08T02:00:00Z',
        },
        {
          id: 'g-3',
          weekId: 'w-1',
          categoryId: 'c-1',
          title: 'Meta Média',
          description: null,
          type: 'BINARY',
          priority: 'MEDIUM',
          targetValue: 1,
          currentValue: 0,
          status: 'PENDING',
          completedAt: null,
          createdAt: '2026-09-08T03:00:00Z',
          updatedAt: '2026-09-08T03:00:00Z',
        },
      ];

      const sorted = sortGoalsByPriority(goals);

      expect(sorted.map((g) => g.title)).toEqual([
        'Meta Alta',
        'Meta Média',
        'Meta Baixa',
      ]);
    });

    it('deve desempatar por data de criação (mais antiga primeiro) quando prioridades forem iguais', () => {
      const goals: Goal[] = [
        {
          id: 'g-2',
          weekId: 'w-1',
          categoryId: 'c-1',
          title: 'Segunda Alta',
          description: null,
          type: 'BINARY',
          priority: 'HIGH',
          targetValue: 1,
          currentValue: 0,
          status: 'PENDING',
          completedAt: null,
          createdAt: '2026-09-08T10:00:00Z',
          updatedAt: '2026-09-08T10:00:00Z',
        },
        {
          id: 'g-1',
          weekId: 'w-1',
          categoryId: 'c-1',
          title: 'Primeira Alta',
          description: null,
          type: 'BINARY',
          priority: 'HIGH',
          targetValue: 1,
          currentValue: 0,
          status: 'PENDING',
          completedAt: null,
          createdAt: '2026-09-08T08:00:00Z',
          updatedAt: '2026-09-08T08:00:00Z',
        },
      ];

      const sorted = sortGoalsByPriority(goals);

      expect(sorted.map((g) => g.title)).toEqual([
        'Primeira Alta',
        'Segunda Alta',
      ]);
    });

    it('deve retornar lista vazia quando receber lista vazia', () => {
      expect(sortGoalsByPriority([])).toEqual([]);
    });
  });

  describe('sortGoalsByCategory e groupGoals', () => {
    const cat = (id: string, name: string, position: number) => ({
      id,
      name,
      description: null,
      position,
      isActive: true,
      createdAt: '2026-09-01T00:00:00Z',
      updatedAt: '2026-09-01T00:00:00Z',
    });
    const make = (id: string, priority: Goal['priority'], category: ReturnType<typeof cat>, createdAt: string): Goal => ({
      id,
      weekId: 'w-1',
      categoryId: category.id,
      category,
      title: id,
      description: null,
      type: 'BINARY',
      priority,
      targetValue: 1,
      currentValue: 0,
      status: 'PENDING',
      completedAt: null,
      createdAt,
      updatedAt: createdAt,
    });
    const saude = cat('c-saude', 'Saúde', 1);
    const estudos = cat('c-estudos', 'Estudos', 0);
    const goals = [
      make('saude-baixa', 'LOW', saude, '2026-09-08T01:00:00Z'),
      make('estudos-media', 'MEDIUM', estudos, '2026-09-08T02:00:00Z'),
      make('saude-alta', 'HIGH', saude, '2026-09-08T03:00:00Z'),
      make('estudos-alta', 'HIGH', estudos, '2026-09-08T04:00:00Z'),
    ];

    it('deve ordenar pela posição da categoria e, dentro dela, pela prioridade', () => {
      expect(sortGoalsByCategory(goals).map((g) => g.id)).toEqual([
        'estudos-alta',
        'estudos-media',
        'saude-alta',
        'saude-baixa',
      ]);
    });

    it('deve agrupar por prioridade omitindo grupos vazios', () => {
      const groups = groupGoals(goals, 'priority');
      expect(groups.map((g) => g.name)).toEqual(['Alta prioridade', 'Média prioridade', 'Baixa prioridade']);
      expect(groups[0].goals.map((g) => g.id)).toEqual(['saude-alta', 'estudos-alta']);
      expect(groupGoals(goals.slice(0, 1), 'priority').map((g) => g.id)).toEqual(['LOW']);
    });

    it('deve agrupar por categoria na ordem definida pelo usuário', () => {
      const groups = groupGoals(goals, 'category');
      expect(groups.map((g) => g.name)).toEqual(['Estudos', 'Saúde']);
      expect(groups[1].goals.map((g) => g.id)).toEqual(['saude-alta', 'saude-baixa']);
    });
  });

  describe('metas movidas para o backlog', () => {
    const make = (id: string, priority: Goal['priority'], postponedAt: string | null): Goal => ({
      id,
      weekId: 'w-1',
      categoryId: 'c-1',
      title: id,
      description: null,
      type: 'BINARY',
      priority,
      targetValue: 1,
      currentValue: 0,
      status: 'PENDING',
      completedAt: null,
      postponedAt,
      createdAt: '2026-09-08T01:00:00Z',
      updatedAt: '2026-09-08T01:00:00Z',
    });

    it('deve indicar se a meta foi movida e coloca-la no fim, mesmo com prioridade alta', () => {
      const goals = [make('movida-alta', 'HIGH', '2026-09-09T00:00:00Z'), make('normal-baixa', 'LOW', null)];

      expect(isGoalPostponed(goals[0])).toBe(true);
      expect(isGoalPostponed(goals[1])).toBe(false);
      expect(sortGoalsByPriority(goals).map((g) => g.id)).toEqual(['normal-baixa', 'movida-alta']);
    });
  });
});
