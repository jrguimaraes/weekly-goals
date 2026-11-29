import { apiClient } from '../lib/api-client';
import type {
  Week,
  WeekStatus,
  CreateWeekInput,
  WeekSummary,
  CloseWeekResponse,
  ApplyRecurringGoalsResponse,
  WeekWithMetrics,
} from '../types/week';

export const weeksService = {
  async list(status?: WeekStatus): Promise<Week[]> {
    const params = status ? { status } : undefined;
    return apiClient.get<Week[]>('/weeks', { params });
  },

  async overview(): Promise<WeekWithMetrics[]> {
    return apiClient.get<WeekWithMetrics[]>('/weeks/overview');
  },

  async getById(id: string): Promise<Week> {
    return apiClient.get<Week>(`/weeks/${id}`);
  },

  async getSummary(id: string): Promise<WeekSummary> {
    return apiClient.get<WeekSummary>(`/weeks/${id}/summary`);
  },

  async create(data: CreateWeekInput): Promise<Week> {
    return apiClient.post<Week>('/weeks', data);
  },

  async activate(id: string): Promise<Week> {
    return apiClient.post<Week>(`/weeks/${id}/activate`);
  },

  async close(id: string): Promise<CloseWeekResponse> {
    return apiClient.post<CloseWeekResponse>(`/weeks/${id}/close`);
  },

  async applyRecurringGoals(id: string): Promise<ApplyRecurringGoalsResponse> {
    return apiClient.post<ApplyRecurringGoalsResponse>(`/weeks/${id}/recurring-goals/apply`);
  },

  async remove(id: string): Promise<Week> {
    return apiClient.delete<Week>(`/weeks/${id}`);
  },
};
