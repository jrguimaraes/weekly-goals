import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GoalStatus, Prisma, Week, WeekStatus } from '@prisma/client';
import { MetricsService } from '../metrics/metrics.service.js';
import { MetricsResult, WeekSummaryResponse } from '../metrics/metrics.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ReportsService } from '../reports/reports.service.js';
import {
  GoalSnapshot,
  REPORT_SCHEMA_VERSION,
  ReportSnapshot,
} from '../reports/reports.types.js';
import { CreateWeekDto } from './dto/create-week.dto.js';
import { ListWeeksQueryDto } from './dto/list-weeks-query.dto.js';

function parseCalendarDate(dateStr: string): Date {
  const parts = dateStr.split('-');
  if (parts.length !== 3) {
    throw new BadRequestException('Formato de data inválido.');
  }

  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new BadRequestException(`Data de calendário inválida: "${dateStr}".`);
  }

  return date;
}

function calculateEndDate(startDate: Date): Date {
  const endDate = new Date(startDate.getTime());
  endDate.setUTCDate(endDate.getUTCDate() + 6);
  return endDate;
}

export function calculateNextWeekPeriod(currentEndDate: Date): {
  nextStartDate: Date;
  nextEndDate: Date;
} {
  const endDate = new Date(currentEndDate);
  const nextStartDate = new Date(
    Date.UTC(
      endDate.getUTCFullYear(),
      endDate.getUTCMonth(),
      endDate.getUTCDate() + 1,
    ),
  );
  const nextEndDate = calculateEndDate(nextStartDate);
  return { nextStartDate, nextEndDate };
}

export interface CloseWeekResponse extends Week {
  nextWeek: Week;
}

export interface ApplyRecurringGoalsResponse {
  createdCount: number;
}

export interface WeekWithMetrics extends Week {
  metrics: MetricsResult;
}

@Injectable()
export class WeeksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly reportsService: ReportsService,
  ) {}

  async create(dto: CreateWeekDto): Promise<Week> {
    const startDate = parseCalendarDate(dto.startDate);
    const endDate = calculateEndDate(startDate);

    const overlapping = await this.prisma.week.findFirst({
      where: {
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
    });

    if (overlapping) {
      throw new ConflictException(
        'Já existe uma semana cadastrada que sobrepõe o período informado.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const week = await tx.week.create({
        data: {
          startDate,
          endDate,
          status: WeekStatus.DRAFT,
        },
      });

      await this.applyRecurringGoals(tx, week.id);

      return week;
    });
  }

  /**
   * Adiciona as metas recorrentes ativas que ainda não existem numa semana aberta (DRAFT ou ACTIVE).
   * Útil para semanas criadas antes da recorrência existir ou para recorrentes cadastradas depois.
   */
  async applyRecurring(id: string): Promise<ApplyRecurringGoalsResponse> {
    const week = await this.findById(id);

    if (week.status === WeekStatus.CLOSED) {
      throw new ConflictException(
        'Não é possível adicionar metas recorrentes a uma semana fechada.',
      );
    }

    const createdCount = await this.prisma.$transaction((tx) =>
      this.applyRecurringGoals(tx, id),
    );

    return { createdCount };
  }

  /**
   * Remove uma semana em planejamento (DRAFT) junto com suas metas.
   * Semanas ativas ou fechadas não podem ser removidas.
   */
  async remove(id: string): Promise<Week> {
    const week = await this.findById(id);

    if (week.status !== WeekStatus.DRAFT) {
      throw new ConflictException(
        'Apenas semanas em planejamento podem ser excluídas.',
      );
    }

    return this.prisma.week.delete({ where: { id } });
  }

  async findAll(query?: ListWeeksQueryDto): Promise<Week[]> {
    return this.prisma.week.findMany({
      where: query?.status ? { status: query.status } : undefined,
      orderBy: { startDate: 'desc' },
    });
  }

  /**
   * Lista as semanas (mais recentes primeiro) com as métricas consolidadas de cada uma.
   * Semanas fechadas usam o snapshot imutável do relatório; as demais são calculadas na hora.
   */
  async findAllWithMetrics(): Promise<WeekWithMetrics[]> {
    const weeks = await this.prisma.week.findMany({
      orderBy: { startDate: 'desc' },
      include: {
        goals: {
          select: { type: true, targetValue: true, currentValue: true, status: true, postponedAt: true },
        },
        report: { select: { snapshot: true } },
      },
    });

    return weeks.map(({ goals, report, ...week }) => {
      const snapshot = report?.snapshot as unknown as ReportSnapshot | undefined;
      const metrics: MetricsResult =
        week.status === WeekStatus.CLOSED && snapshot?.metrics
          ? snapshot.metrics
          : this.metricsService.calculateMetrics(goals);
      return { ...week, metrics };
    });
  }

  async findById(id: string): Promise<Week> {
    const week = await this.prisma.week.findUnique({
      where: { id },
    });

    if (!week) {
      throw new NotFoundException(`Semana com id "${id}" não encontrada.`);
    }

    return week;
  }

  async activate(id: string): Promise<Week> {
    const week = await this.findById(id);

    if (week.status === WeekStatus.ACTIVE) {
      throw new ConflictException('A semana já está ativa.');
    }

    if (week.status === WeekStatus.CLOSED) {
      throw new ConflictException('Semanas fechadas não podem ser reativadas.');
    }

    if (week.status !== WeekStatus.DRAFT) {
      throw new ConflictException(
        `Apenas semanas em DRAFT podem ser ativadas. Status atual: ${week.status}.`,
      );
    }

    const activeWeek = await this.prisma.week.findFirst({
      where: {
        status: WeekStatus.ACTIVE,
        id: { not: id },
      },
    });

    if (activeWeek) {
      throw new ConflictException(
        'Já existe uma semana ativa no momento. Feche-a antes de ativar uma nova semana.',
      );
    }

    return this.prisma.week.update({
      where: { id },
      data: {
        status: WeekStatus.ACTIVE,
      },
    });
  }

  async close(id: string): Promise<CloseWeekResponse> {
    const week = await this.findById(id);

    if (week.status === WeekStatus.CLOSED) {
      throw new ConflictException('A semana já está fechada.');
    }

    if (week.status !== WeekStatus.ACTIVE) {
      throw new ConflictException(
        `Apenas semanas com status ACTIVE podem ser fechadas. Status atual: ${week.status}.`,
      );
    }

    const closedAt = new Date();

    return this.prisma.$transaction(async (tx) => {
      const goals = await tx.goal.findMany({
        where: { weekId: id },
        include: { category: true },
        orderBy: { createdAt: 'asc' },
      });

      const categories = await tx.category.findMany({
        where: {
          OR: [{ isActive: true }, { goals: { some: { weekId: id } } }],
        },
        orderBy: [{ position: 'asc' }, { name: 'asc' }],
      });

      const closedWeekState: Week = {
        ...week,
        status: WeekStatus.CLOSED,
        closedAt,
      };

      const summary = this.metricsService.buildWeekSummary(
        closedWeekState,
        goals,
        categories,
      );

      const goalSnapshots: GoalSnapshot[] = goals.map((goal) => ({
        id: goal.id,
        title: goal.title,
        description: goal.description,
        notes: goal.notes ?? null,
        type: goal.type,
        priority: goal.priority,
        targetValue: goal.targetValue,
        currentValue: goal.currentValue,
        status: goal.status,
        completedAt: goal.completedAt ? goal.completedAt.toISOString() : null,
        postponedAt: goal.postponedAt ? goal.postponedAt.toISOString() : null,
        categoryId: goal.categoryId,
        categoryName: goal.category?.name,
      }));

      const snapshot: ReportSnapshot = {
        ...summary,
        version: REPORT_SCHEMA_VERSION,
        generatedAt: closedAt.toISOString(),
        goals: goalSnapshots,
      };

      const updatedWeek = await tx.week.update({
        where: { id },
        data: {
          status: WeekStatus.CLOSED,
          closedAt,
        },
      });

      await this.reportsService.create(id, snapshot, REPORT_SCHEMA_VERSION, tx);

      const { nextStartDate, nextEndDate } = calculateNextWeekPeriod(week.endDate);

      let nextWeek = await tx.week.findFirst({
        where: {
          id: { not: id },
          startDate: { lte: nextEndDate },
          endDate: { gte: nextStartDate },
        },
      });

      if (!nextWeek) {
        nextWeek = await tx.week.create({
          data: {
            startDate: nextStartDate,
            endDate: nextEndDate,
            status: WeekStatus.DRAFT,
          },
        });
      }

      // Semanas ACTIVE ou CLOSED já em andamento/congeladas não recebem metas recorrentes
      if (nextWeek.status === WeekStatus.DRAFT) {
        await this.applyRecurringGoals(tx, nextWeek.id);
      }

      return {
        ...updatedWeek,
        nextWeek,
      };
    });
  }

  /**
   * Cria na semana informada as metas recorrentes ativas (de categorias ativas)
   * que ainda não possuem meta equivalente (mesma categoria e título, sem diferenciar maiúsculas).
   * Retorna a quantidade de metas criadas.
   */
  private async applyRecurringGoals(
    tx: Prisma.TransactionClient,
    weekId: string,
  ): Promise<number> {
    const activeRecurringGoals = await tx.recurringGoal.findMany({
      where: {
        active: true,
        category: { isActive: true },
      },
      orderBy: { createdAt: 'asc' },
    });

    if (activeRecurringGoals.length === 0) {
      return 0;
    }

    const existingGoals = await tx.goal.findMany({
      where: { weekId },
      select: { title: true, categoryId: true },
    });

    const normalize = (title: string) => title.trim().toLowerCase();
    const existingKeys = new Set(
      existingGoals.map((g) => `${g.categoryId}::${normalize(g.title)}`),
    );

    let createdCount = 0;
    for (const recurring of activeRecurringGoals) {
      const key = `${recurring.categoryId}::${normalize(recurring.title)}`;
      if (existingKeys.has(key)) {
        continue;
      }

      await tx.goal.create({
        data: {
          weekId,
          categoryId: recurring.categoryId,
          title: recurring.title,
          description: recurring.description,
          notes: null,
          type: recurring.type,
          priority: recurring.priority,
          targetValue: recurring.targetValue,
          currentValue: 0,
          status: GoalStatus.PENDING,
          completedAt: null,
        },
      });
      existingKeys.add(key);
      createdCount++;
    }

    return createdCount;
  }

  async getSummary(id: string): Promise<WeekSummaryResponse> {
    const week = await this.findById(id);

    const goals = await this.prisma.goal.findMany({
      where: { weekId: id },
      orderBy: { createdAt: 'asc' },
    });

    const categories = await this.prisma.category.findMany({
      where: {
        OR: [{ isActive: true }, { goals: { some: { weekId: id } } }],
      },
      orderBy: [{ position: 'asc' }, { name: 'asc' }],
    });

    return this.metricsService.buildWeekSummary(week, goals, categories);
  }
}
