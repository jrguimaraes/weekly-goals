import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { GoalPriority, GoalStatus, GoalType, WeekStatus } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { BacklogGoalsService } from './backlog-goals.service.js';

describe('BacklogGoalsService', () => {
  let service: BacklogGoalsService;
  let prisma: any;

  const category = { id: 'cat-1', name: 'Estudos', isActive: true };
  const item = {
    id: 'bl-1',
    categoryId: 'cat-1',
    title: 'Curso de Docker',
    description: 'Trilha básica',
    notes: 'Ver playlist',
    type: GoalType.QUANTITY,
    priority: GoalPriority.HIGH,
    targetValue: 3,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    prisma = {
      backlogGoal: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      goal: { create: vi.fn() },
      week: { findUnique: vi.fn() },
      category: { findUnique: vi.fn() },
      $transaction: vi.fn(),
    };
    prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(prisma));

    const module: TestingModule = await Test.createTestingModule({
      providers: [BacklogGoalsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(BacklogGoalsService);
  });

  describe('findById', () => {
    it('deve lançar NotFoundException quando a meta não existir', async () => {
      prisma.backlogGoal.findUnique.mockResolvedValue(null);
      await expect(service.findById('x')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('deve criar meta QUANTITY com título aparado e prioridade padrão MEDIUM', async () => {
      prisma.category.findUnique.mockResolvedValue(category);
      prisma.backlogGoal.create.mockResolvedValue(item);

      await service.create({
        categoryId: 'cat-1',
        title: '  Curso de Docker ',
        type: GoalType.QUANTITY,
        targetValue: 3,
      });

      expect(prisma.backlogGoal.create).toHaveBeenCalledWith({
        data: {
          categoryId: 'cat-1',
          title: 'Curso de Docker',
          description: null,
          notes: null,
          type: GoalType.QUANTITY,
          priority: GoalPriority.MEDIUM,
          targetValue: 3,
        },
        include: { category: true },
      });
    });

    it('deve fixar targetValue em 1 para metas BINARY', async () => {
      prisma.category.findUnique.mockResolvedValue(category);
      prisma.backlogGoal.create.mockResolvedValue(item);

      await service.create({ categoryId: 'cat-1', title: 'Ler', type: GoalType.BINARY });

      expect(prisma.backlogGoal.create.mock.calls[0][0].data.targetValue).toBe(1);
    });

    it('deve rejeitar QUANTITY sem targetValue e categoria inativa', async () => {
      prisma.category.findUnique.mockResolvedValue(category);
      await expect(
        service.create({ categoryId: 'cat-1', title: 'Ler', type: GoalType.QUANTITY }),
      ).rejects.toThrow(BadRequestException);

      prisma.category.findUnique.mockResolvedValue({ ...category, isActive: false });
      await expect(
        service.create({ categoryId: 'cat-1', title: 'Ler', type: GoalType.BINARY }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.backlogGoal.create).not.toHaveBeenCalled();
    });

    it('deve lançar NotFoundException para categoria inexistente', async () => {
      prisma.category.findUnique.mockResolvedValue(null);
      await expect(
        service.create({ categoryId: 'x', title: 'Ler', type: GoalType.BINARY }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('deve rejeitar targetValue diferente de 1 em meta BINARY', async () => {
      prisma.backlogGoal.findUnique.mockResolvedValue({ ...item, type: GoalType.BINARY });
      await expect(service.update('bl-1', { targetValue: 2 })).rejects.toThrow(BadRequestException);
    });

    it('deve atualizar campos informados e limpar observações vazias', async () => {
      prisma.backlogGoal.findUnique.mockResolvedValue(item);
      prisma.backlogGoal.update.mockResolvedValue(item);

      await service.update('bl-1', { title: ' Novo ', notes: '  ' });

      expect(prisma.backlogGoal.update).toHaveBeenCalledWith({
        where: { id: 'bl-1' },
        data: expect.objectContaining({ title: 'Novo', notes: null }),
        include: { category: true },
      });
    });
  });

  describe('remove', () => {
    it('deve excluir a meta existente e falhar se não existir', async () => {
      prisma.backlogGoal.findUnique.mockResolvedValue(item);
      prisma.backlogGoal.delete.mockResolvedValue(item);
      await expect(service.remove('bl-1')).resolves.toEqual(item);

      prisma.backlogGoal.findUnique.mockResolvedValue(null);
      await expect(service.remove('x')).rejects.toThrow(NotFoundException);
    });
  });

  describe('addToWeek', () => {
    it('deve criar a meta na semana e remover o item do backlog', async () => {
      prisma.backlogGoal.findUnique.mockResolvedValue(item);
      prisma.week.findUnique.mockResolvedValue({ id: 'w-1', status: WeekStatus.ACTIVE });
      prisma.category.findUnique.mockResolvedValue(category);
      prisma.goal.create.mockResolvedValue({ id: 'g-1' });

      const result = await service.addToWeek('bl-1', 'w-1');

      expect(prisma.goal.create).toHaveBeenCalledWith({
        data: {
          weekId: 'w-1',
          categoryId: 'cat-1',
          title: 'Curso de Docker',
          description: 'Trilha básica',
          notes: 'Ver playlist',
          type: GoalType.QUANTITY,
          priority: GoalPriority.HIGH,
          targetValue: 3,
          currentValue: 0,
          status: GoalStatus.PENDING,
        },
        include: { category: true },
      });
      expect(prisma.backlogGoal.delete).toHaveBeenCalledWith({ where: { id: 'bl-1' } });
      expect(result).toEqual({ id: 'g-1' });
    });

    it('deve recusar semana inexistente, fechada ou categoria inativa sem alterar o backlog', async () => {
      prisma.backlogGoal.findUnique.mockResolvedValue(item);

      prisma.week.findUnique.mockResolvedValue(null);
      await expect(service.addToWeek('bl-1', 'x')).rejects.toThrow(NotFoundException);

      prisma.week.findUnique.mockResolvedValue({ id: 'w-1', status: WeekStatus.CLOSED });
      await expect(service.addToWeek('bl-1', 'w-1')).rejects.toThrow(ConflictException);

      prisma.week.findUnique.mockResolvedValue({ id: 'w-1', status: WeekStatus.DRAFT });
      prisma.category.findUnique.mockResolvedValue({ ...category, isActive: false });
      await expect(service.addToWeek('bl-1', 'w-1')).rejects.toThrow(BadRequestException);

      expect(prisma.goal.create).not.toHaveBeenCalled();
      expect(prisma.backlogGoal.delete).not.toHaveBeenCalled();
    });
  });
});
