import type { Category } from './category';
import type { GoalPriority, GoalType } from './goal';

export interface BacklogGoal {
  id: string;
  categoryId: string;
  title: string;
  description: string | null;
  notes: string | null;
  type: GoalType;
  priority: GoalPriority;
  targetValue: number;
  createdAt: string;
  updatedAt: string;
  category?: Category;
}

export interface CreateBacklogGoalInput {
  categoryId: string;
  title: string;
  description?: string;
  notes?: string;
  type: GoalType;
  priority?: GoalPriority;
  targetValue?: number;
}

export interface UpdateBacklogGoalInput {
  categoryId?: string;
  title?: string;
  description?: string | null;
  notes?: string | null;
  priority?: GoalPriority;
  targetValue?: number;
}
