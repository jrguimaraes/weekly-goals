import { apiClient } from '../lib/api-client';
import type { BacklogGoal } from '../types/backlog-goal';
import type {
  Goal,
  CreateGoalInput,
  UpdateGoalInput,
  GoalFilters,
  ImportGoalsInput,
  ImportableGoalsResponse,
} from '../types/goal';

export const goalsService = {
  async listByWeek(weekId: string, filters?: GoalFilters): Promise<Goal[]> {
    const params = filters
      ? {
          categoryId: filters.categoryId,
          status: filters.status,
        }
      : undefined;
    return apiClient.get<Goal[]>(`/weeks/${weekId}/goals`, { params });
  },

  async getById(id: string): Promise<Goal> {
    return apiClient.get<Goal>(`/goals/${id}`);
  },

  async create(weekId: string, data: CreateGoalInput): Promise<Goal> {
    return apiClient.post<Goal>(`/weeks/${weekId}/goals`, data);
  },

  async update(id: string, data: UpdateGoalInput): Promise<Goal> {
    return apiClient.patch<Goal>(`/goals/${id}`, data);
  },

  async delete(id: string): Promise<Goal> {
    return apiClient.delete<Goal>(`/goals/${id}`);
  },

  async moveToBacklog(id: string): Promise<BacklogGoal> {
    return apiClient.post<BacklogGoal>(`/goals/${id}/move-to-backlog`);
  },

  async updateProgress(id: string, currentValue: number): Promise<Goal> {
    return apiClient.patch<Goal>(`/goals/${id}/progress`, { currentValue });
  },

  async getImportable(weekId: string): Promise<ImportableGoalsResponse> {
    return apiClient.get<ImportableGoalsResponse>(`/weeks/${weekId}/goals/importable`);
  },

  async importGoals(weekId: string, data: ImportGoalsInput): Promise<Goal[]> {
    return apiClient.post<Goal[]>(`/weeks/${weekId}/goals/import`, data);
  },
};
