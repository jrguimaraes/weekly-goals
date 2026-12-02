import { apiClient } from '../lib/api-client';
import type { Goal } from '../types/goal';
import type {
  BacklogGoal,
  CreateBacklogGoalInput,
  UpdateBacklogGoalInput,
} from '../types/backlog-goal';

export const backlogGoalsService = {
  async list(): Promise<BacklogGoal[]> {
    return apiClient.get<BacklogGoal[]>('/backlog-goals');
  },

  async create(data: CreateBacklogGoalInput): Promise<BacklogGoal> {
    return apiClient.post<BacklogGoal>('/backlog-goals', data);
  },

  async update(id: string, data: UpdateBacklogGoalInput): Promise<BacklogGoal> {
    return apiClient.patch<BacklogGoal>(`/backlog-goals/${id}`, data);
  },

  async remove(id: string): Promise<BacklogGoal> {
    return apiClient.delete<BacklogGoal>(`/backlog-goals/${id}`);
  },

  /** Cria a meta na semana informada e a remove do backlog. */
  async addToWeek(id: string, weekId: string): Promise<Goal> {
    return apiClient.post<Goal>(`/backlog-goals/${id}/add-to-week`, { weekId });
  },
};
