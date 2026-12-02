import type { Goal, GoalPriority } from '../types/goal';

const PRIORITY_WEIGHT: Record<GoalPriority, number> = {
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

/** Indica se a meta foi movida para o backlog durante a semana. */
export function isGoalPostponed(goal: Pick<Goal, 'postponedAt'>): boolean {
  return Boolean(goal.postponedAt);
}

/**
 * Ordena uma lista de metas pela prioridade em ordem decrescente (HIGH > MEDIUM > LOW).
 * Em caso de empate de prioridade, preserva a ordem cronológica por data de criação.
 */
export function sortGoalsByPriority(goals: Goal[]): Goal[] {
  return [...goals].sort((a, b) => {
    const postponedDiff = Number(isGoalPostponed(a)) - Number(isGoalPostponed(b));
    if (postponedDiff !== 0) return postponedDiff;
    const pDiff = (PRIORITY_WEIGHT[b.priority] ?? 0) - (PRIORITY_WEIGHT[a.priority] ?? 0);
    if (pDiff !== 0) return pDiff;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

export type GoalSortMode = 'priority' | 'category';

export const PRIORITY_LABELS: Record<GoalPriority, string> = {
  HIGH: 'Alta prioridade',
  MEDIUM: 'Média prioridade',
  LOW: 'Baixa prioridade',
};

export interface GoalGroup {
  id: string;
  name: string;
  goals: Goal[];
}

function compareCategory(a: Goal, b: Goal): number {
  const posA = a.category?.position ?? Number.MAX_SAFE_INTEGER;
  const posB = b.category?.position ?? Number.MAX_SAFE_INTEGER;
  if (posA !== posB) return posA - posB;
  return (a.category?.name ?? '').localeCompare(b.category?.name ?? '', 'pt-BR');
}

/**
 * Ordena metas pela ordem das categorias (posição definida pelo usuário) e, dentro de cada
 * categoria, pela prioridade.
 */
export function sortGoalsByCategory(goals: Goal[]): Goal[] {
  const byPriority = sortGoalsByPriority(goals);
  const index = new Map(byPriority.map((g, i) => [g.id, i]));
  return byPriority.sort((a, b) => compareCategory(a, b) || index.get(a.id)! - index.get(b.id)!);
}

export function sortGoals(goals: Goal[], mode: GoalSortMode): Goal[] {
  return mode === 'category' ? sortGoalsByCategory(goals) : sortGoalsByPriority(goals);
}

/**
 * Agrupa metas por prioridade (Alta → Baixa) ou por categoria (na ordem das categorias),
 * mantendo a ordenação de `sortGoals` dentro de cada grupo e omitindo grupos vazios.
 */
export function groupGoals(goals: Goal[], mode: GoalSortMode): GoalGroup[] {
  const groups = new Map<string, GoalGroup>();
  for (const goal of sortGoals(goals, mode)) {
    const id = mode === 'category' ? goal.categoryId : goal.priority;
    const name =
      mode === 'category' ? goal.category?.name ?? 'Sem categoria' : PRIORITY_LABELS[goal.priority];
    const group = groups.get(id) ?? { id, name, goals: [] };
    group.goals.push(goal);
    groups.set(id, group);
  }
  return [...groups.values()];
}
