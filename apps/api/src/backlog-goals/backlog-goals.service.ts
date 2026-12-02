import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BacklogGoal,
  Goal,
  GoalPriority,
  GoalStatus,
  GoalType,
  WeekStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBacklogGoalDto } from './dto/create-backlog-goal.dto.js';
import { UpdateBacklogGoalDto } from './dto/update-backlog-goal.dto.js';

@Injectable()
export class BacklogGoalsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<BacklogGoal[]> {
    return this.prisma.backlogGoal.findMany({
      orderBy: { createdAt: 'asc' },
      include: { category: true },
    });
  }

  async findById(id: string): Promise<BacklogGoal> {
    const item = await this.prisma.backlogGoal.findUnique({
      where: { id },
      include: { category: true },
    });

    if (!item) {
      throw new NotFoundException(`Meta do backlog com id "${id}" não encontrada.`);
    }

    return item;
  }

  async create(dto: CreateBacklogGoalDto): Promise<BacklogGoal> {
    await this.assertActiveCategory(dto.categoryId);

    let targetValue: number;
    if (dto.type === GoalType.BINARY) {
      if (dto.targetValue !== undefined && dto.targetValue !== 1) {
        throw new BadRequestException('Para metas do tipo BINARY, targetValue deve ser 1.');
      }
      targetValue = 1;
    } else if (dto.type === GoalType.QUANTITY) {
      if (dto.targetValue === undefined || dto.targetValue === null || dto.targetValue <= 0) {
        throw new BadRequestException(
          'Para metas do tipo QUANTITY, targetValue é obrigatório e deve ser maior que 0.',
        );
      }
      targetValue = dto.targetValue;
    } else {
      throw new BadRequestException('Tipo de meta inválido.');
    }

    return this.prisma.backlogGoal.create({
      data: {
        categoryId: dto.categoryId,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        notes: dto.notes?.trim() || null,
        type: dto.type,
        priority: dto.priority ?? GoalPriority.MEDIUM,
        targetValue,
      },
      include: { category: true },
    });
  }

  async update(id: string, dto: UpdateBacklogGoalDto): Promise<BacklogGoal> {
    const item = await this.findById(id);

    if (dto.categoryId && dto.categoryId !== item.categoryId) {
      await this.assertActiveCategory(dto.categoryId);
    }

    if (dto.targetValue !== undefined) {
      if (item.type === GoalType.BINARY && dto.targetValue !== 1) {
        throw new BadRequestException('Para metas do tipo BINARY, targetValue deve ser 1.');
      }
      if (item.type === GoalType.QUANTITY && dto.targetValue <= 0) {
        throw new BadRequestException('Para metas do tipo QUANTITY, targetValue deve ser maior que 0.');
      }
    }

    return this.prisma.backlogGoal.update({
      where: { id },
      data: {
        categoryId: dto.categoryId,
        title: dto.title !== undefined ? dto.title.trim() : undefined,
        description: dto.description !== undefined ? dto.description?.trim() || null : undefined,
        notes: dto.notes !== undefined ? dto.notes?.trim() || null : undefined,
        priority: dto.priority,
        targetValue: dto.targetValue,
      },
      include: { category: true },
    });
  }

  async remove(id: string): Promise<BacklogGoal> {
    await this.findById(id);

    return this.prisma.backlogGoal.delete({
      where: { id },
      include: { category: true },
    });
  }

  /**
   * Cria a meta na semana informada (em planejamento ou ativa) e remove o item do backlog,
   * de forma atômica.
   */
  async addToWeek(id: string, weekId: string): Promise<Goal> {
    const item = await this.findById(id);

    const week = await this.prisma.week.findUnique({ where: { id: weekId } });
    if (!week) {
      throw new NotFoundException(`Semana com id "${weekId}" não encontrada.`);
    }
    if (week.status === WeekStatus.CLOSED) {
      throw new ConflictException('Não é possível adicionar metas a uma semana fechada.');
    }

    await this.assertActiveCategory(item.categoryId);

    return this.prisma.$transaction(async (tx) => {
      const goal = await tx.goal.create({
        data: {
          weekId,
          categoryId: item.categoryId,
          title: item.title,
          description: item.description,
          notes: item.notes,
          type: item.type,
          priority: item.priority,
          targetValue: item.targetValue,
          currentValue: 0,
          status: GoalStatus.PENDING,
        },
        include: { category: true },
      });
      await tx.backlogGoal.delete({ where: { id } });
      return goal;
    });
  }

  private async assertActiveCategory(categoryId: string): Promise<void> {
    const category = await this.prisma.category.findUnique({ where: { id: categoryId } });

    if (!category) {
      throw new NotFoundException(`Categoria com id "${categoryId}" não encontrada.`);
    }
    if (!category.isActive) {
      throw new BadRequestException('Não é possível associar uma meta a uma categoria inativa.');
    }
  }
}
