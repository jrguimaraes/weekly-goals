import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  GoalPriority,
  GoalStatus,
  GoalType,
  WeekStatus,
} from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { GoalsService } from './goals.service.js';

describe('GoalsService', () => {
  let service: GoalsService;
  let prismaService: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GoalsService,
        {
          provide: PrismaService,
          useValue: {
            goal: {
              findUnique: vi.fn(),
              findMany: vi.fn(),
              create: vi.fn(),
              update: vi.fn(),
              delete: vi.fn(),
            },
            week: {
              findUnique: vi.fn(),
              findFirst: vi.fn(),
            },
            category: {
              findUnique: vi.fn(),
            },
            recurringGoal: {
              findMany: vi.fn(),
              create: vi.fn(),
              update: vi.fn(),
            },
            $transaction: vi.fn(),
          },

        },
      ],
    }).compile();

    service = module.get<GoalsService>(GoalsService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  it('deve estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const mockWeek = {
      id: 'week-1',
      startDate: new Date('2026-09-07'),
      endDate: new Date('2026-09-13'),
      status: WeekStatus.DRAFT,
      closedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockCategory = {
      id: 'cat-1',
      name: 'Saúde',
      description: null,
      position: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('deve criar uma meta BINARY com targetValue fixado em 1 e status PENDING', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(mockWeek);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue(mockCategory);

      const createdGoal = {
        id: 'goal-1',
        weekId: 'week-1',
        categoryId: 'cat-1',
        title: 'Beber 2L de água diariamente',
        description: 'Manter hidratação',
        notes: null,
        type: GoalType.BINARY,
        priority: GoalPriority.MEDIUM,
        targetValue: 1,
        currentValue: 0,
        status: GoalStatus.PENDING,
        completedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        category: mockCategory,
      };

      vi.spyOn(prismaService.goal, 'create').mockResolvedValue(createdGoal);

      const result = await service.create('week-1', {
        categoryId: 'cat-1',
        title: 'Beber 2L de água diariamente',
        description: 'Manter hidratação',
        type: GoalType.BINARY,
      });

      expect(prismaService.goal.create).toHaveBeenCalledWith({
        data: {
          weekId: 'week-1',
          categoryId: 'cat-1',
          title: 'Beber 2L de água diariamente',
          description: 'Manter hidratação',
          notes: null,
          type: GoalType.BINARY,
          priority: GoalPriority.MEDIUM,
          targetValue: 1,
          currentValue: 0,
          status: GoalStatus.PENDING,
        },
        include: {
          category: true,
        },
      });
      expect(result).toEqual(createdGoal);
    });

    it('deve criar uma meta QUANTITY com targetValue e priority especificados', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(mockWeek);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue(mockCategory);

      const createdGoal = {
        id: 'goal-2',
        weekId: 'week-1',
        categoryId: 'cat-1',
        title: 'Correr quilômetros',
        description: null,
        notes: null,
        type: GoalType.QUANTITY,
        priority: GoalPriority.HIGH,
        targetValue: 25,
        currentValue: 0,
        status: GoalStatus.PENDING,
        completedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        category: mockCategory,
      };

      vi.spyOn(prismaService.goal, 'create').mockResolvedValue(createdGoal);

      const result = await service.create('week-1', {
        categoryId: 'cat-1',
        title: 'Correr quilômetros',
        type: GoalType.QUANTITY,
        priority: GoalPriority.HIGH,
        targetValue: 25,
      });

      expect(prismaService.goal.create).toHaveBeenCalledWith({
        data: {
          weekId: 'week-1',
          categoryId: 'cat-1',
          title: 'Correr quilômetros',
          description: null,
          notes: null,
          type: GoalType.QUANTITY,
          priority: GoalPriority.HIGH,
          targetValue: 25,
          currentValue: 0,
          status: GoalStatus.PENDING,
        },
        include: {
          category: true,
        },
      });
      expect(result).toEqual(createdGoal);
    });

    it('deve permitir criar metas quando a semana estiver em ACTIVE', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue({
        ...mockWeek,
        status: WeekStatus.ACTIVE,
      });
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue(mockCategory);
      vi.spyOn(prismaService.goal, 'create').mockResolvedValue({} as any);

      await service.create('week-1', {
        categoryId: 'cat-1',
        title: 'Meta em semana ativa',
        type: GoalType.BINARY,
      });

      expect(prismaService.goal.create).toHaveBeenCalled();
    });

    it('deve lançar NotFoundException se a semana não existir', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(null);

      await expect(
        service.create('week-inexistente', {
          categoryId: 'cat-1',
          title: 'Meta',
          type: GoalType.BINARY,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('deve lançar ConflictException se a semana estiver CLOSED', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue({
        ...mockWeek,
        status: WeekStatus.CLOSED,
      });

      await expect(
        service.create('week-1', {
          categoryId: 'cat-1',
          title: 'Meta',
          type: GoalType.BINARY,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('deve lançar NotFoundException se a categoria não existir', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(mockWeek);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue(null);

      await expect(
        service.create('week-1', {
          categoryId: 'cat-inexistente',
          title: 'Meta',
          type: GoalType.BINARY,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('deve lançar BadRequestException se a categoria estiver inativa', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(mockWeek);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue({
        ...mockCategory,
        isActive: false,
      });

      await expect(
        service.create('week-1', {
          categoryId: 'cat-1',
          title: 'Meta',
          type: GoalType.BINARY,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se meta BINARY for informada com targetValue !== 1', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(mockWeek);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue(mockCategory);

      await expect(
        service.create('week-1', {
          categoryId: 'cat-1',
          title: 'Meta',
          type: GoalType.BINARY,
          targetValue: 2,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve aceitar meta BINARY com targetValue explicitamente igual a 1', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(mockWeek);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue(mockCategory);
      vi.spyOn(prismaService.goal, 'create').mockResolvedValue({} as any);

      await service.create('week-1', {
        categoryId: 'cat-1',
        title: 'Meta BINARY com 1',
        type: GoalType.BINARY,
        targetValue: 1,
      });

      expect(prismaService.goal.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            targetValue: 1,
          }),
        }),
      );
    });

    it('deve lançar BadRequestException se meta QUANTITY não tiver targetValue', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(mockWeek);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue(mockCategory);

      await expect(
        service.create('week-1', {
          categoryId: 'cat-1',
          title: 'Meta QUANTITY sem target',
          type: GoalType.QUANTITY,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se meta QUANTITY tiver targetValue <= 0', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(mockWeek);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue(mockCategory);

      await expect(
        service.create('week-1', {
          categoryId: 'cat-1',
          title: 'Meta QUANTITY com target 0',
          type: GoalType.QUANTITY,
          targetValue: 0,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve criar apenas a Goal sem tocar em RecurringGoal quando isRecurring for falso ou omitido', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(mockWeek);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue(mockCategory);
      const createdGoal = { id: 'g-normal', title: 'Normal' } as any;
      vi.spyOn(prismaService.goal, 'create').mockResolvedValue(createdGoal);

      const result = await service.create('week-1', {
        categoryId: 'cat-1',
        title: 'Meta normal',
        type: GoalType.BINARY,
        isRecurring: false,
      });

      expect(prismaService.goal.create).toHaveBeenCalled();
      expect(prismaService.$transaction).not.toHaveBeenCalled();
      expect(result).toEqual(createdGoal);
    });

    it('deve criar a Goal e a RecurringGoal dentro de transação quando isRecurring for verdadeiro', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(mockWeek);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue(mockCategory);

      const createdGoal = { id: 'g-1', title: 'Estudar Anki' } as any;
      const txMock = {
        goal: {
          create: vi.fn().mockResolvedValue(createdGoal),
        },
        recurringGoal: {
          findMany: vi.fn().mockResolvedValue([]),
          create: vi.fn().mockResolvedValue({ id: 'rec-1' }),
          update: vi.fn(),
        },
      };

      vi.spyOn(prismaService, '$transaction').mockImplementation(async (callback: any) => {
        return callback(txMock);
      });

      const result = await service.create('week-1', {
        categoryId: 'cat-1',
        title: 'Estudar Anki',
        description: 'Cards diários',
        type: GoalType.QUANTITY,
        targetValue: 5,
        priority: GoalPriority.HIGH,
        isRecurring: true,
      });

      expect(prismaService.$transaction).toHaveBeenCalled();
      expect(txMock.goal.create).toHaveBeenCalledWith({
        data: {
          weekId: 'week-1',
          categoryId: 'cat-1',
          title: 'Estudar Anki',
          description: 'Cards diários',
          notes: null,
          type: GoalType.QUANTITY,
          priority: GoalPriority.HIGH,
          targetValue: 5,
          currentValue: 0,
          status: GoalStatus.PENDING,
        },
        include: { category: true },
      });
      expect(txMock.recurringGoal.create).toHaveBeenCalledWith({
        data: {
          categoryId: 'cat-1',
          title: 'Estudar Anki',
          description: 'Cards diários',
          type: GoalType.QUANTITY,
          priority: GoalPriority.HIGH,
          targetValue: 5,
          active: true,
        },
      });
      expect(result).toEqual(createdGoal);
    });

    it('deve reativar e atualizar RecurringGoal existente ao criar Goal com isRecurring: true', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(mockWeek);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue(mockCategory);

      const createdGoal = { id: 'g-1', title: 'Estudar Anki' } as any;
      const existingRec = { id: 'rec-1', title: 'estudar anki', categoryId: 'cat-1', active: false };
      const txMock = {
        goal: {
          create: vi.fn().mockResolvedValue(createdGoal),
        },
        recurringGoal: {
          findMany: vi.fn().mockResolvedValue([existingRec]),
          create: vi.fn(),
          update: vi.fn().mockResolvedValue({ ...existingRec, active: true }),
        },
      };

      vi.spyOn(prismaService, '$transaction').mockImplementation(async (callback: any) => {
        return callback(txMock);
      });

      const result = await service.create('week-1', {
        categoryId: 'cat-1',
        title: 'Estudar Anki',
        type: GoalType.QUANTITY,
        targetValue: 10,
        isRecurring: true,
      });

      expect(txMock.recurringGoal.update).toHaveBeenCalledWith({
        where: { id: 'rec-1' },
        data: {
          active: true,
          description: null,
          type: GoalType.QUANTITY,
          priority: GoalPriority.MEDIUM,
          targetValue: 10,
        },
      });
      expect(txMock.recurringGoal.create).not.toHaveBeenCalled();
      expect(result).toEqual(createdGoal);
    });
  });

  describe('findById', () => {
    it('deve retornar a meta com categoria vinculada com sucesso', async () => {
      const mockGoal = {
        id: 'goal-1',
        weekId: 'week-1',
        categoryId: 'cat-1',
        title: 'Meta de Teste',
        description: 'Descrição de teste',
        type: GoalType.BINARY,
        priority: GoalPriority.MEDIUM,
        targetValue: 1,
        currentValue: 0,
        status: GoalStatus.PENDING,
        completedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        category: {
          id: 'cat-1',
          name: 'Saúde',
          description: null,
          position: 0,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      };

      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoal);

      const result = await service.findById('goal-1');

      expect(prismaService.goal.findUnique).toHaveBeenCalledWith({
        where: { id: 'goal-1' },
        include: { category: true },
      });
      expect(result).toEqual(mockGoal);
    });

    it('deve lançar NotFoundException quando a meta não existir', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(null);

      await expect(service.findById('inexistente')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByWeekId', () => {
    const mockWeek = {
      id: 'week-1',
      startDate: new Date('2026-09-07'),
      endDate: new Date('2026-09-13'),
      status: WeekStatus.DRAFT,
      closedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('deve listar metas vinculadas à semana ordenadas por createdAt asc', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(mockWeek);

      const mockGoals = [
        {
          id: 'goal-1',
          weekId: 'week-1',
          categoryId: 'cat-1',
          title: 'Meta de Teste',
          description: null,
          type: GoalType.QUANTITY,
          priority: GoalPriority.HIGH,
          targetValue: 5,
          currentValue: 2,
          status: GoalStatus.IN_PROGRESS,
          completedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          category: {
            id: 'cat-1',
            name: 'Treino',
            description: null,
            position: 1,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        },
      ];

      vi.spyOn(prismaService.goal, 'findMany').mockResolvedValue(mockGoals);

      const result = await service.findByWeekId('week-1');

      expect(prismaService.week.findUnique).toHaveBeenCalledWith({
        where: { id: 'week-1' },
      });
      expect(prismaService.goal.findMany).toHaveBeenCalledWith({
        where: { weekId: 'week-1' },
        orderBy: { createdAt: 'asc' },
        include: { category: true },
      });
      expect(result).toEqual(mockGoals);
    });

    it('deve filtrar metas por categoryId e status quando fornecidos', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(mockWeek);
      vi.spyOn(prismaService.goal, 'findMany').mockResolvedValue([]);

      await service.findByWeekId('week-1', {
        categoryId: 'cat-1',
        status: GoalStatus.PENDING,
      });

      expect(prismaService.goal.findMany).toHaveBeenCalledWith({
        where: {
          weekId: 'week-1',
          categoryId: 'cat-1',
          status: GoalStatus.PENDING,
        },
        orderBy: { createdAt: 'asc' },
        include: { category: true },
      });
    });

    it('deve lançar NotFoundException se a semana não existir ao listar metas', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(null);

      await expect(service.findByWeekId('inexistente')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    const mockWeekDraft = {
      id: 'week-1',
      startDate: new Date('2026-09-07'),
      endDate: new Date('2026-09-13'),
      status: WeekStatus.DRAFT,
      closedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockWeekActive = {
      ...mockWeekDraft,
      status: WeekStatus.ACTIVE,
    };

    const mockWeekClosed = {
      ...mockWeekDraft,
      status: WeekStatus.CLOSED,
      closedAt: new Date(),
    };

    const mockCategory = {
      id: 'cat-1',
      name: 'Saúde',
      description: null,
      position: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockGoalQuantity = {
      id: 'goal-1',
      weekId: 'week-1',
      categoryId: 'cat-1',
      title: 'Correr 10km',
      description: 'Na praia',
      type: GoalType.QUANTITY,
      priority: GoalPriority.MEDIUM,
      targetValue: 10,
      currentValue: 5,
      status: GoalStatus.IN_PROGRESS,
      completedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      week: mockWeekDraft,
      category: mockCategory,
    };

    it('deve atualizar com sucesso titulo e descricao de uma meta em semana DRAFT', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);
      vi.spyOn(prismaService.goal, 'update').mockResolvedValue({
        ...mockGoalQuantity,
        title: 'Correr 12km',
        description: 'No parque',
      });

      const result = await service.update('goal-1', {
        title: '  Correr 12km  ',
        description: '  No parque  ',
      });

      expect(prismaService.goal.update).toHaveBeenCalledWith({
        where: { id: 'goal-1' },
        data: {
          title: 'Correr 12km',
          description: 'No parque',
        },
        include: { category: true },
      });
      expect(result.title).toBe('Correr 12km');
    });

    it('deve atualizar com sucesso as notas/contexto de uma meta', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);
      vi.spyOn(prismaService.goal, 'update').mockResolvedValue({
        ...mockGoalQuantity,
        notes: 'Superei a meta correndo no sábado',
      });

      const result = await service.update('goal-1', {
        notes: '  Superei a meta correndo no sábado  ',
      });

      expect(prismaService.goal.update).toHaveBeenCalledWith({
        where: { id: 'goal-1' },
        data: {
          notes: 'Superei a meta correndo no sábado',
        },
        include: { category: true },
      });
      expect(result.notes).toBe('Superei a meta correndo no sábado');
    });

    it('deve permitir atualizar meta em semana ACTIVE', async () => {
      const goalInActiveWeek = {
        ...mockGoalQuantity,
        week: mockWeekActive,
      };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(goalInActiveWeek);
      vi.spyOn(prismaService.goal, 'update').mockResolvedValue({
        ...goalInActiveWeek,
        priority: GoalPriority.HIGH,
      });

      const result = await service.update('goal-1', {
        priority: GoalPriority.HIGH,
      });

      expect(prismaService.goal.update).toHaveBeenCalledWith({
        where: { id: 'goal-1' },
        data: { priority: GoalPriority.HIGH },
        include: { category: true },
      });
      expect(result.priority).toBe(GoalPriority.HIGH);
    });

    it('deve rejeitar atualizacao em semana CLOSED com ConflictException', async () => {
      const goalInClosedWeek = {
        ...mockGoalQuantity,
        week: mockWeekClosed,
      };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(goalInClosedWeek);

      await expect(
        service.update('goal-1', { title: 'Novo título' }),
      ).rejects.toThrow(ConflictException);
    });

    it('deve lancar NotFoundException se a meta nao existir ao atualizar', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(null);

      await expect(
        service.update('inexistente', { title: 'Novo título' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('deve atualizar categoria quando ela existir e estiver ativa', async () => {
      const newCategory = {
        id: 'cat-2',
        name: 'Estudos',
        description: null,
        position: 1,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue(newCategory);
      vi.spyOn(prismaService.goal, 'update').mockResolvedValue({
        ...mockGoalQuantity,
        categoryId: 'cat-2',
        category: newCategory,
      });

      const result = await service.update('goal-1', { categoryId: 'cat-2' });

      expect(prismaService.category.findUnique).toHaveBeenCalledWith({
        where: { id: 'cat-2' },
      });
      expect(prismaService.goal.update).toHaveBeenCalledWith({
        where: { id: 'goal-1' },
        data: { categoryId: 'cat-2' },
        include: { category: true },
      });
      expect(result.categoryId).toBe('cat-2');
    });

    it('deve lancar NotFoundException ao tentar associar categoria inexistente', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue(null);

      await expect(
        service.update('goal-1', { categoryId: 'cat-inexistente' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('deve lancar BadRequestException ao tentar associar categoria inativa', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);
      vi.spyOn(prismaService.category, 'findUnique').mockResolvedValue({
        ...mockCategory,
        isActive: false,
      });

      await expect(
        service.update('goal-1', { categoryId: 'cat-1' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve rejeitar targetValue diferente de 1 para meta BINARY', async () => {
      const mockGoalBinary = {
        ...mockGoalQuantity,
        type: GoalType.BINARY,
        targetValue: 1,
        currentValue: 0,
        status: GoalStatus.PENDING,
      };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalBinary);

      await expect(
        service.update('goal-1', { targetValue: 5 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve rejeitar tentativa de alterar o type de QUANTITY para BINARY com BadRequestException', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);

      await expect(
        service.update('goal-1', { type: GoalType.BINARY } as any),
      ).rejects.toThrow(
        new BadRequestException('O tipo da meta não pode ser alterado após a criação.'),
      );
    });

    it('deve rejeitar tentativa de alterar o type de BINARY para QUANTITY com BadRequestException', async () => {
      const mockGoalBinary = {
        ...mockGoalQuantity,
        type: GoalType.BINARY,
        targetValue: 1,
        currentValue: 0,
        status: GoalStatus.PENDING,
      };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalBinary);

      await expect(
        service.update('goal-1', { type: GoalType.QUANTITY } as any),
      ).rejects.toThrow(
        new BadRequestException('O tipo da meta não pode ser alterado após a criação.'),
      );
    });

    it('deve atualizar titulo, descricao e prioridade mantendo o type e valores originais intactos', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);
      vi.spyOn(prismaService.goal, 'update').mockResolvedValue({
        ...mockGoalQuantity,
        title: 'Novo Título',
        description: 'Nova Descrição',
        priority: GoalPriority.LOW,
      });

      const result = await service.update('goal-1', {
        title: 'Novo Título',
        description: 'Nova Descrição',
        priority: GoalPriority.LOW,
      });

      expect(prismaService.goal.update).toHaveBeenCalledWith({
        where: { id: 'goal-1' },
        data: {
          title: 'Novo Título',
          description: 'Nova Descrição',
          priority: GoalPriority.LOW,
        },
        include: { category: true },
      });
      expect(result.type).toBe(mockGoalQuantity.type);
      expect(result.targetValue).toBe(mockGoalQuantity.targetValue);
      expect(result.currentValue).toBe(mockGoalQuantity.currentValue);
    });

    it('deve rejeitar targetValue menor ou igual a zero para meta QUANTITY', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);

      await expect(
        service.update('goal-1', { targetValue: 0 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve ajustar status para COMPLETED quando targetValue for reduzido para menor ou igual a currentValue', async () => {
      // currentValue é 5, novo targetValue é 4 -> meta concluída
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);
      vi.spyOn(prismaService.goal, 'update').mockImplementation(async (args) => ({
        ...mockGoalQuantity,
        ...args.data,
      } as any));

      const result = await service.update('goal-1', { targetValue: 4 });

      expect(result.status).toBe(GoalStatus.COMPLETED);
      expect(result.targetValue).toBe(4);
      expect(result.completedAt).toBeInstanceOf(Date);
    });

    it('deve ajustar status para IN_PROGRESS e limpar completedAt quando targetValue for aumentado acima de currentValue', async () => {
      // meta estava COMPLETED com currentValue 10 e targetValue 10
      const completedGoal = {
        ...mockGoalQuantity,
        targetValue: 10,
        currentValue: 10,
        status: GoalStatus.COMPLETED,
        completedAt: new Date(),
      };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(completedGoal);
      vi.spyOn(prismaService.goal, 'update').mockImplementation(async (args) => ({
        ...completedGoal,
        ...args.data,
      } as any));

      const result = await service.update('goal-1', { targetValue: 15 });

      expect(result.status).toBe(GoalStatus.IN_PROGRESS);
      expect(result.targetValue).toBe(15);
      expect(result.completedAt).toBeNull();
    });

    it('deve manter status PENDING e completedAt nulo quando currentValue for 0', async () => {
      const pendingGoal = {
        ...mockGoalQuantity,
        currentValue: 0,
        status: GoalStatus.PENDING,
        completedAt: null,
      };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(pendingGoal);
      vi.spyOn(prismaService.goal, 'update').mockImplementation(async (args) => ({
        ...pendingGoal,
        ...args.data,
      } as any));

      const result = await service.update('goal-1', { targetValue: 20 });

      expect(result.status).toBe(GoalStatus.PENDING);
      expect(result.targetValue).toBe(20);
      expect(result.completedAt).toBeNull();
    });

    it('deve transformar uma Goal em recorrente durante a edição em semana DRAFT ao passar isRecurring: true', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);

      const txMock = {
        goal: {
          update: vi.fn().mockResolvedValue(mockGoalQuantity),
        },
        recurringGoal: {
          findMany: vi.fn().mockResolvedValue([]),
          create: vi.fn().mockResolvedValue({ id: 'rec-new' }),
          update: vi.fn(),
        },
      };

      vi.spyOn(prismaService, '$transaction').mockImplementation(async (cb: any) => cb(txMock));

      const result = await service.update('goal-1', { isRecurring: true });

      expect(prismaService.$transaction).toHaveBeenCalled();
      expect(txMock.recurringGoal.create).toHaveBeenCalledWith({
        data: {
          categoryId: 'cat-1',
          title: 'Correr 10km',
          description: 'Na praia',
          type: GoalType.QUANTITY,
          priority: GoalPriority.MEDIUM,
          targetValue: 10,
          active: true,
        },
      });
      expect(result).toEqual(mockGoalQuantity);
    });

    it('deve desativar a recorrência correspondente ao passar isRecurring: false durante a edição em semana DRAFT', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);

      const existingRec = {
        id: 'rec-1',
        categoryId: 'cat-1',
        title: 'correr 10km',
        active: true,
      };

      const txMock = {
        goal: {
          update: vi.fn().mockResolvedValue(mockGoalQuantity),
        },
        recurringGoal: {
          findMany: vi.fn().mockResolvedValue([existingRec]),
          update: vi.fn().mockResolvedValue({ ...existingRec, active: false }),
        },
      };

      vi.spyOn(prismaService, '$transaction').mockImplementation(async (cb: any) => cb(txMock));

      await service.update('goal-1', { isRecurring: false });

      expect(txMock.recurringGoal.update).toHaveBeenCalledWith({
        where: { id: 'rec-1' },
        data: { active: false },
      });
    });

    it('não deve permitir alterar recorrência pela edição da Goal em semana ACTIVE', async () => {
      const activeGoal = {
        ...mockGoalQuantity,
        week: mockWeekActive,
      };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(activeGoal);

      await expect(
        service.update('goal-1', { isRecurring: true }),
      ).rejects.toThrow(
        new ConflictException(
          'A recorrência de uma meta só pode ser alterada enquanto a semana estiver em planejamento (DRAFT).',
        ),
      );
    });

    it('não deve permitir alterar recorrência pela edição da Goal em semana CLOSED', async () => {
      const closedGoal = {
        ...mockGoalQuantity,
        week: mockWeekClosed,
      };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(closedGoal);

      await expect(
        service.update('goal-1', { isRecurring: true }),
      ).rejects.toThrow(ConflictException);
    });

    it('editar uma Goal semanal que já seja recorrente não deve atualizar automaticamente os dados da RecurringGoal', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);
      vi.spyOn(prismaService.goal, 'update').mockResolvedValue({
        ...mockGoalQuantity,
        targetValue: 15,
      });

      // Usuário edita o targetValue semanal de 10 para 15 sem mexer na recorrência (isRecurring undefined)
      await service.update('goal-1', { targetValue: 15 });

      expect(prismaService.$transaction).not.toHaveBeenCalled();
      expect(prismaService.goal.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'goal-1' },
          data: expect.objectContaining({ targetValue: 15 }),
        }),
      );
    });

    it('evita criação de RecurringGoal duplicada ao marcar isRecurring: true se já existir uma correspondente', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);

      const existingPausedRec = {
        id: 'rec-existing',
        categoryId: 'cat-1',
        title: 'correr 10km',
        active: false,
      };

      const txMock = {
        goal: {
          update: vi.fn().mockResolvedValue(mockGoalQuantity),
        },
        recurringGoal: {
          findMany: vi.fn().mockResolvedValue([existingPausedRec]),
          create: vi.fn(),
          update: vi.fn().mockResolvedValue({ ...existingPausedRec, active: true }),
        },
      };

      vi.spyOn(prismaService, '$transaction').mockImplementation(async (cb: any) => cb(txMock));

      await service.update('goal-1', { isRecurring: true });

      expect(txMock.recurringGoal.create).not.toHaveBeenCalled();
      expect(txMock.recurringGoal.update).toHaveBeenCalledWith({
        where: { id: 'rec-existing' },
        data: { active: true },
      });
    });
  });

  describe('delete', () => {
    const mockWeekDraft = {
      id: 'week-1',
      startDate: new Date('2026-09-07'),
      endDate: new Date('2026-09-13'),
      status: WeekStatus.DRAFT,
      closedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockWeekActive = {
      ...mockWeekDraft,
      status: WeekStatus.ACTIVE,
    };

    const mockWeekClosed = {
      ...mockWeekDraft,
      status: WeekStatus.CLOSED,
      closedAt: new Date(),
    };

    const mockGoal = {
      id: 'goal-1',
      weekId: 'week-1',
      categoryId: 'cat-1',
      title: 'Meta para remover',
      description: null,
      type: GoalType.BINARY,
      priority: GoalPriority.LOW,
      targetValue: 1,
      currentValue: 0,
      status: GoalStatus.PENDING,
      completedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      week: mockWeekDraft,
      category: {
        id: 'cat-1',
        name: 'Saúde',
        description: null,
        position: 0,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };

    it('deve remover meta de semana em DRAFT com sucesso', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoal);
      vi.spyOn(prismaService.goal, 'delete').mockResolvedValue(mockGoal);

      const result = await service.delete('goal-1');

      expect(prismaService.goal.findUnique).toHaveBeenCalledWith({
        where: { id: 'goal-1' },
        include: { week: true },
      });
      expect(prismaService.goal.delete).toHaveBeenCalledWith({
        where: { id: 'goal-1' },
        include: { category: true },
      });
      expect(result).toEqual(mockGoal);
    });

    it('deve remover meta de semana em ACTIVE com sucesso', async () => {
      const activeGoal = { ...mockGoal, week: mockWeekActive };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(activeGoal);
      vi.spyOn(prismaService.goal, 'delete').mockResolvedValue(activeGoal);

      const result = await service.delete('goal-1');

      expect(result).toEqual(activeGoal);
    });

    it('deve rejeitar remocao de meta em semana CLOSED com ConflictException', async () => {
      const closedGoal = { ...mockGoal, week: mockWeekClosed };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(closedGoal);

      await expect(service.delete('goal-1')).rejects.toThrow(ConflictException);
      expect(prismaService.goal.delete).not.toHaveBeenCalled();
    });

    it('deve lancar NotFoundException ao tentar remover meta inexistente', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(null);

      await expect(service.delete('inexistente')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('deve permitir chamar remove como alias de delete', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoal);
      vi.spyOn(prismaService.goal, 'delete').mockResolvedValue(mockGoal);

      const result = await service.remove('goal-1');

      expect(result).toEqual(mockGoal);
    });
  });

  describe('updateProgress', () => {
    const mockWeekDraft = {
      id: 'week-1',
      startDate: new Date('2026-09-07'),
      endDate: new Date('2026-09-13'),
      status: WeekStatus.DRAFT,
      closedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockWeekActive = {
      ...mockWeekDraft,
      status: WeekStatus.ACTIVE,
    };

    const mockWeekClosed = {
      ...mockWeekDraft,
      status: WeekStatus.CLOSED,
      closedAt: new Date(),
    };

    const mockCategory = {
      id: 'cat-1',
      name: 'Saúde',
      description: null,
      position: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockGoalBinary = {
      id: 'goal-bin',
      weekId: 'week-1',
      categoryId: 'cat-1',
      title: 'Beber 2L de água diariamente',
      description: null,
      type: GoalType.BINARY,
      priority: GoalPriority.MEDIUM,
      targetValue: 1,
      currentValue: 0,
      status: GoalStatus.PENDING,
      completedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      week: mockWeekActive,
      category: mockCategory,
    };

    const mockGoalQuantity = {
      id: 'goal-qty',
      weekId: 'week-1',
      categoryId: 'cat-1',
      title: 'Correr 10km',
      description: null,
      type: GoalType.QUANTITY,
      priority: GoalPriority.HIGH,
      targetValue: 10,
      currentValue: 0,
      status: GoalStatus.PENDING,
      completedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      week: mockWeekActive,
      category: mockCategory,
    };

    it('deve atualizar meta BINARY para COMPLETED com completedAt quando currentValue for 1', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalBinary);
      vi.spyOn(prismaService.goal, 'update').mockImplementation(async (args) => ({
        ...mockGoalBinary,
        ...args.data,
      } as any));

      const result = await service.updateProgress('goal-bin', {
        currentValue: 1,
      });

      expect(prismaService.goal.update).toHaveBeenCalledWith({
        where: { id: 'goal-bin' },
        data: {
          currentValue: 1,
          status: GoalStatus.COMPLETED,
          completedAt: expect.any(Date),
        },
        include: { category: true },
      });
      expect(result.status).toBe(GoalStatus.COMPLETED);
      expect(result.currentValue).toBe(1);
      expect(result.completedAt).toBeInstanceOf(Date);
    });

    it('deve atualizar meta BINARY para PENDING e limpar completedAt quando currentValue for 0', async () => {
      const completedBinary = {
        ...mockGoalBinary,
        currentValue: 1,
        status: GoalStatus.COMPLETED,
        completedAt: new Date(),
      };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(completedBinary);
      vi.spyOn(prismaService.goal, 'update').mockImplementation(async (args) => ({
        ...completedBinary,
        ...args.data,
      } as any));

      const result = await service.updateProgress('goal-bin', {
        currentValue: 0,
      });

      expect(prismaService.goal.update).toHaveBeenCalledWith({
        where: { id: 'goal-bin' },
        data: {
          currentValue: 0,
          status: GoalStatus.PENDING,
          completedAt: null,
        },
        include: { category: true },
      });
      expect(result.status).toBe(GoalStatus.PENDING);
      expect(result.currentValue).toBe(0);
      expect(result.completedAt).toBeNull();
    });

    it('deve rejeitar registro de progresso em semana DRAFT com ConflictException', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue({
        ...mockGoalBinary,
        week: mockWeekDraft,
      });
      const updateSpy = vi.spyOn(prismaService.goal, 'update');

      await expect(
        service.updateProgress('goal-bin', { currentValue: 1 }),
      ).rejects.toThrow(ConflictException);
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it('deve rejeitar currentValue diferente de 0 e 1 para meta BINARY com BadRequestException', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalBinary);

      await expect(
        service.updateProgress('goal-bin', { currentValue: 2 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve atualizar meta QUANTITY para IN_PROGRESS e completedAt null quando progresso for parcial', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);
      vi.spyOn(prismaService.goal, 'update').mockImplementation(async (args) => ({
        ...mockGoalQuantity,
        ...args.data,
      } as any));

      const result = await service.updateProgress('goal-qty', {
        currentValue: 5,
      });

      expect(result.status).toBe(GoalStatus.IN_PROGRESS);
      expect(result.currentValue).toBe(5);
      expect(result.completedAt).toBeNull();
    });

    it('deve atualizar meta QUANTITY para COMPLETED quando atingir o target exato', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);
      vi.spyOn(prismaService.goal, 'update').mockImplementation(async (args) => ({
        ...mockGoalQuantity,
        ...args.data,
      } as any));

      const result = await service.updateProgress('goal-qty', {
        currentValue: 10,
      });

      expect(result.status).toBe(GoalStatus.COMPLETED);
      expect(result.currentValue).toBe(10);
      expect(result.completedAt).toBeInstanceOf(Date);
    });

    it('deve atualizar meta QUANTITY para COMPLETED quando superar o target', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);
      vi.spyOn(prismaService.goal, 'update').mockImplementation(async (args) => ({
        ...mockGoalQuantity,
        ...args.data,
      } as any));

      const result = await service.updateProgress('goal-qty', {
        currentValue: 15,
      });

      expect(result.status).toBe(GoalStatus.COMPLETED);
      expect(result.currentValue).toBe(15);
      expect(result.completedAt).toBeInstanceOf(Date);
    });

    it('deve manter completedAt original se meta QUANTITY ja estava COMPLETED e progresso aumentou', async () => {
      const originalCompletedAt = new Date('2026-09-08T10:00:00Z');
      const alreadyCompleted = {
        ...mockGoalQuantity,
        currentValue: 10,
        status: GoalStatus.COMPLETED,
        completedAt: originalCompletedAt,
      };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(alreadyCompleted);
      vi.spyOn(prismaService.goal, 'update').mockImplementation(async (args) => ({
        ...alreadyCompleted,
        ...args.data,
      } as any));

      const result = await service.updateProgress('goal-qty', {
        currentValue: 12,
      });

      expect(result.status).toBe(GoalStatus.COMPLETED);
      expect(result.completedAt).toBe(originalCompletedAt);
    });

    it('deve reverter para IN_PROGRESS e limpar completedAt se progresso for reduzido abaixo da meta', async () => {
      const completedGoal = {
        ...mockGoalQuantity,
        currentValue: 10,
        status: GoalStatus.COMPLETED,
        completedAt: new Date(),
      };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(completedGoal);
      vi.spyOn(prismaService.goal, 'update').mockImplementation(async (args) => ({
        ...completedGoal,
        ...args.data,
      } as any));

      const result = await service.updateProgress('goal-qty', {
        currentValue: 6,
      });

      expect(result.status).toBe(GoalStatus.IN_PROGRESS);
      expect(result.currentValue).toBe(6);
      expect(result.completedAt).toBeNull();
    });

    it('deve reverter para PENDING e limpar completedAt se progresso for reduzido a zero', async () => {
      const inProgressGoal = {
        ...mockGoalQuantity,
        currentValue: 4,
        status: GoalStatus.IN_PROGRESS,
        completedAt: null,
      };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(inProgressGoal);
      vi.spyOn(prismaService.goal, 'update').mockImplementation(async (args) => ({
        ...inProgressGoal,
        ...args.data,
      } as any));

      const result = await service.updateProgress('goal-qty', {
        currentValue: 0,
      });

      expect(result.status).toBe(GoalStatus.PENDING);
      expect(result.currentValue).toBe(0);
      expect(result.completedAt).toBeNull();
    });

    it('deve rejeitar currentValue negativo para meta QUANTITY com BadRequestException', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(mockGoalQuantity);

      await expect(
        service.updateProgress('goal-qty', { currentValue: -2 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve rejeitar atualizacao de progresso em semana CLOSED com ConflictException', async () => {
      const closedGoal = { ...mockGoalQuantity, week: mockWeekClosed };
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(closedGoal);

      await expect(
        service.updateProgress('goal-qty', { currentValue: 5 }),
      ).rejects.toThrow(ConflictException);
    });

    it('deve lancar NotFoundException se a meta nao existir ao atualizar progresso', async () => {
      vi.spyOn(prismaService.goal, 'findUnique').mockResolvedValue(null);

      await expect(
        service.updateProgress('inexistente', { currentValue: 5 }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getImportableFromPreviousWeek', () => {
    const draftWeek = {
      id: 'week-current',
      startDate: new Date('2026-09-29T00:00:00.000Z'),
      endDate: new Date('2026-10-05T00:00:00.000Z'),
      status: WeekStatus.DRAFT,
      closedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const previousWeek = {
      id: 'week-prev',
      startDate: new Date('2026-09-22T00:00:00.000Z'),
      endDate: new Date('2026-09-28T00:00:00.000Z'),
      status: WeekStatus.CLOSED,
      closedAt: new Date('2026-09-28T23:59:59.000Z'),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const catIngles = { id: 'cat-ingles', name: 'Inglês', isActive: true };
    const catSaude = { id: 'cat-saude', name: 'Saúde', isActive: true };

    const prevGoal1 = {
      id: 'goal-prev-1',
      weekId: 'week-prev',
      categoryId: 'cat-ingles',
      title: 'Anki',
      description: 'Revisar vocabulário',
      notes: 'Fiz todos os dias com sucesso',
      type: GoalType.QUANTITY,
      priority: GoalPriority.HIGH,
      targetValue: 3,
      currentValue: 3,
      status: GoalStatus.COMPLETED,
      completedAt: new Date(),
      category: catIngles,
    };

    const prevGoal2 = {
      id: 'goal-prev-2',
      weekId: 'week-prev',
      categoryId: 'cat-saude',
      title: 'Exercício físico',
      description: null,
      notes: null,
      type: GoalType.QUANTITY,
      priority: GoalPriority.MEDIUM,
      targetValue: 5,
      currentValue: 2,
      status: GoalStatus.IN_PROGRESS,
      completedAt: null,
      category: catSaude,
    };

    it('deve listar metas da semana anterior com identificação de duplicidades existentes na semana atual', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(draftWeek);
      vi.spyOn(prismaService.week, 'findFirst').mockResolvedValue(previousWeek);
      vi.spyOn(prismaService.goal, 'findMany')
        .mockResolvedValueOnce([prevGoal1, prevGoal2] as any) // metas da semana anterior
        .mockResolvedValueOnce([{ title: 'anki', categoryId: 'cat-ingles' }] as any); // metas atuais

      const result = await service.getImportableFromPreviousWeek('week-current');

      expect(result.previousWeek).toEqual({
        id: 'week-prev',
        startDate: previousWeek.startDate,
        endDate: previousWeek.endDate,
      });
      expect(result.goals).toHaveLength(2);

      // Meta 'Anki' já existe na semana (mesma categoria e título case-insensitive)
      const ankiItem = result.goals.find((g) => g.id === 'goal-prev-1');
      expect(ankiItem?.isAlreadyPresent).toBe(true);

      // Meta 'Exercício físico' não existe na semana
      const exItem = result.goals.find((g) => g.id === 'goal-prev-2');
      expect(exItem?.isAlreadyPresent).toBe(false);
    });

    it('deve retornar previousWeek null e lista vazia caso não exista semana anterior', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(draftWeek);
      vi.spyOn(prismaService.week, 'findFirst').mockResolvedValue(null);

      const result = await service.getImportableFromPreviousWeek('week-current');

      expect(result.previousWeek).toBeNull();
      expect(result.goals).toEqual([]);
    });

    it('deve retornar previousWeek com lista vazia caso a semana anterior não possua metas', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(draftWeek);
      vi.spyOn(prismaService.week, 'findFirst').mockResolvedValue(previousWeek);
      vi.spyOn(prismaService.goal, 'findMany')
        .mockResolvedValueOnce([]) // sem metas na semana anterior
        .mockResolvedValueOnce([]);

      const result = await service.getImportableFromPreviousWeek('week-current');

      expect(result.previousWeek?.id).toBe('week-prev');
      expect(result.goals).toEqual([]);
    });

    it('deve impedir consulta se a semana não for encontrada', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(null);

      await expect(
        service.getImportableFromPreviousWeek('inexistente'),
      ).rejects.toThrow(NotFoundException);
    });

    it('deve impedir consulta em semana com status ACTIVE com ConflictException', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue({
        ...draftWeek,
        status: WeekStatus.ACTIVE,
      });

      await expect(
        service.getImportableFromPreviousWeek('week-current'),
      ).rejects.toThrow(
        new ConflictException(
          'A importação de metas é permitida apenas para semanas em planejamento (DRAFT).',
        ),
      );
    });

    it('deve impedir consulta em semana com status CLOSED com ConflictException', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue({
        ...draftWeek,
        status: WeekStatus.CLOSED,
      });

      await expect(
        service.getImportableFromPreviousWeek('week-current'),
      ).rejects.toThrow(
        new ConflictException(
          'A importação de metas é permitida apenas para semanas em planejamento (DRAFT).',
        ),
      );
    });
  });

  describe('importFromPreviousWeek', () => {
    const draftWeek = {
      id: 'week-current',
      startDate: new Date('2026-09-29T00:00:00.000Z'),
      endDate: new Date('2026-10-05T00:00:00.000Z'),
      status: WeekStatus.DRAFT,
      closedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const previousWeek = {
      id: 'week-prev',
      startDate: new Date('2026-09-22T00:00:00.000Z'),
      endDate: new Date('2026-09-28T00:00:00.000Z'),
      status: WeekStatus.CLOSED,
      closedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const catIngles = { id: 'cat-ingles', name: 'Inglês', isActive: true };
    const catSaude = { id: 'cat-saude', name: 'Saúde', isActive: true };

    const prevGoal1 = {
      id: 'goal-prev-1',
      weekId: 'week-prev',
      categoryId: 'cat-ingles',
      title: 'Anki',
      description: 'Revisar vocabulário',
      notes: 'Observações que não devem ser copiadas',
      type: GoalType.QUANTITY,
      priority: GoalPriority.HIGH,
      targetValue: 3,
      currentValue: 3,
      status: GoalStatus.COMPLETED,
      completedAt: new Date('2026-09-25T10:00:00.000Z'),
      category: catIngles,
    };

    const prevGoal2 = {
      id: 'goal-prev-2',
      weekId: 'week-prev',
      categoryId: 'cat-saude',
      title: 'Exercício físico',
      description: 'Academia ou corrida',
      notes: 'Contexto anterior',
      type: GoalType.BINARY,
      priority: GoalPriority.MEDIUM,
      targetValue: 1,
      currentValue: 1,
      status: GoalStatus.COMPLETED,
      completedAt: new Date('2026-09-26T10:00:00.000Z'),
      category: catSaude,
    };

    it('deve importar uma meta com sucesso, resetando progresso/status e limpando notas/contexto', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(draftWeek);
      vi.spyOn(prismaService.week, 'findFirst').mockResolvedValue(previousWeek);
      vi.spyOn(prismaService.goal, 'findMany')
        .mockResolvedValueOnce([prevGoal1] as any) // sourceGoals
        .mockResolvedValueOnce([]); // currentGoals (sem duplicatas)

      const createdGoal = {
        id: 'new-goal-1',
        weekId: 'week-current',
        categoryId: 'cat-ingles',
        title: 'Anki',
        description: 'Revisar vocabulário',
        notes: null,
        type: GoalType.QUANTITY,
        priority: GoalPriority.HIGH,
        targetValue: 3,
        currentValue: 0,
        status: GoalStatus.PENDING,
        completedAt: null,
        category: catIngles,
      };

      const mockTx = {
        goal: {
          create: vi.fn().mockResolvedValue(createdGoal),
        },
      };
      vi.spyOn(prismaService, '$transaction').mockImplementation(async (cb: any) => cb(mockTx));

      const result = await service.importFromPreviousWeek('week-current', {
        goalIds: ['goal-prev-1'],
      });

      expect(mockTx.goal.create).toHaveBeenCalledWith({
        data: {
          weekId: 'week-current',
          categoryId: 'cat-ingles',
          title: 'Anki',
          description: 'Revisar vocabulário',
          notes: null, // Contexto não foi copiado!
          type: GoalType.QUANTITY,
          priority: GoalPriority.HIGH,
          targetValue: 3,
          currentValue: 0, // Resetado!
          status: GoalStatus.PENDING, // Resetado!
          completedAt: null, // Resetado!
        },
        include: {
          category: true,
        },
      });

      expect(result).toHaveLength(1);
      expect(result[0].currentValue).toBe(0);
      expect(result[0].status).toBe(GoalStatus.PENDING);
      expect(result[0].completedAt).toBeNull();
      expect(result[0].notes).toBeNull();
    });

    it('deve importar múltiplas metas de uma vez na mesma transação', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(draftWeek);
      vi.spyOn(prismaService.week, 'findFirst').mockResolvedValue(previousWeek);
      vi.spyOn(prismaService.goal, 'findMany')
        .mockResolvedValueOnce([prevGoal1, prevGoal2] as any)
        .mockResolvedValueOnce([]);

      const mockTx = {
        goal: {
          create: vi
            .fn()
            .mockResolvedValueOnce({ ...prevGoal1, id: 'g1', currentValue: 0, status: GoalStatus.PENDING, notes: null })
            .mockResolvedValueOnce({ ...prevGoal2, id: 'g2', currentValue: 0, status: GoalStatus.PENDING, notes: null }),
        },
      };
      vi.spyOn(prismaService, '$transaction').mockImplementation(async (cb: any) => cb(mockTx));

      const result = await service.importFromPreviousWeek('week-current', {
        goalIds: ['goal-prev-1', 'goal-prev-2'],
      });

      expect(result).toHaveLength(2);
      expect(mockTx.goal.create).toHaveBeenCalledTimes(2);
    });

    it('deve evitar duplicidade ao importar, ignorando metas que já existem na semana atual', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(draftWeek);
      vi.spyOn(prismaService.week, 'findFirst').mockResolvedValue(previousWeek);
      vi.spyOn(prismaService.goal, 'findMany')
        .mockResolvedValueOnce([prevGoal1, prevGoal2] as any) // selecionou ambas
        .mockResolvedValueOnce([{ title: 'Anki', categoryId: 'cat-ingles' }] as any); // mas 'Anki' já existe

      const mockTx = {
        goal: {
          create: vi.fn().mockResolvedValue({
            ...prevGoal2,
            id: 'new-g2',
            currentValue: 0,
            status: GoalStatus.PENDING,
            notes: null,
          }),
        },
      };
      vi.spyOn(prismaService, '$transaction').mockImplementation(async (cb: any) => cb(mockTx));

      const result = await service.importFromPreviousWeek('week-current', {
        goalIds: ['goal-prev-1', 'goal-prev-2'],
      });

      // Apenas a meta não duplicada foi importada
      expect(mockTx.goal.create).toHaveBeenCalledTimes(1);
      expect(mockTx.goal.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title: 'Exercício físico',
            categoryId: 'cat-saude',
          }),
        }),
      );
      expect(result).toHaveLength(1);
    });

    it('deve retornar array vazio se todas as metas selecionadas já existirem na semana atual', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(draftWeek);
      vi.spyOn(prismaService.week, 'findFirst').mockResolvedValue(previousWeek);
      vi.spyOn(prismaService.goal, 'findMany')
        .mockResolvedValueOnce([prevGoal1] as any)
        .mockResolvedValueOnce([{ title: 'Anki', categoryId: 'cat-ingles' }] as any);

      const result = await service.importFromPreviousWeek('week-current', {
        goalIds: ['goal-prev-1'],
      });

      expect(result).toEqual([]);
    });

    it('deve rejeitar importação se a semana atual estiver com status ACTIVE', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue({
        ...draftWeek,
        status: WeekStatus.ACTIVE,
      });

      await expect(
        service.importFromPreviousWeek('week-current', { goalIds: ['goal-1'] }),
      ).rejects.toThrow(
        new ConflictException(
          'A importação de metas é permitida apenas para semanas em planejamento (DRAFT).',
        ),
      );
    });

    it('deve rejeitar importação se a semana atual estiver com status CLOSED', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue({
        ...draftWeek,
        status: WeekStatus.CLOSED,
      });

      await expect(
        service.importFromPreviousWeek('week-current', { goalIds: ['goal-1'] }),
      ).rejects.toThrow(
        new ConflictException(
          'A importação de metas é permitida apenas para semanas em planejamento (DRAFT).',
        ),
      );
    });

    it('deve lançar BadRequestException se não houver semana anterior cadastrada', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(draftWeek);
      vi.spyOn(prismaService.week, 'findFirst').mockResolvedValue(null);

      await expect(
        service.importFromPreviousWeek('week-current', { goalIds: ['goal-1'] }),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar NotFoundException se os IDs informados não pertencerem à semana anterior', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(draftWeek);
      vi.spyOn(prismaService.week, 'findFirst').mockResolvedValue(previousWeek);
      vi.spyOn(prismaService.goal, 'findMany').mockResolvedValueOnce([]); // nenhum encontrado

      await expect(
        service.importFromPreviousWeek('week-current', { goalIds: ['id-invalido'] }),
      ).rejects.toThrow(NotFoundException);
    });

    it('deve lançar BadRequestException se a categoria da meta importada foi desativada', async () => {
      vi.spyOn(prismaService.week, 'findUnique').mockResolvedValue(draftWeek);
      vi.spyOn(prismaService.week, 'findFirst').mockResolvedValue(previousWeek);
      vi.spyOn(prismaService.goal, 'findMany')
        .mockResolvedValueOnce([{ ...prevGoal1, category: { ...catIngles, isActive: false } }] as any)
        .mockResolvedValueOnce([]);

      await expect(
        service.importFromPreviousWeek('week-current', { goalIds: ['goal-prev-1'] }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('moveToBacklog', () => {
    const goal = {
      id: 'goal-1',
      weekId: 'week-1',
      categoryId: 'cat-1',
      title: 'Estudar Docker',
      description: 'Trilha',
      notes: 'Ver vídeo',
      type: GoalType.QUANTITY,
      priority: GoalPriority.HIGH,
      targetValue: 4,
      currentValue: 2,
      status: GoalStatus.IN_PROGRESS,
      completedAt: null,
      postponedAt: null,
    };

    function mockTransaction() {
      const tx = {
        backlogGoal: { create: vi.fn().mockResolvedValue({ id: 'bl-1' }) },
        goal: { update: vi.fn(), delete: vi.fn() },
      };
      vi.mocked(prismaService.$transaction).mockImplementation(
        (async (cb: (t: unknown) => unknown) => cb(tx)) as never,
      );
      return tx;
    }

    it('em semana ativa deve criar o item no backlog e manter a meta marcada como movida e pendente', async () => {
      vi.mocked(prismaService.goal.findUnique).mockResolvedValue({
        ...goal,
        week: { status: WeekStatus.ACTIVE },
      } as any);
      const tx = mockTransaction();

      const result = await service.moveToBacklog('goal-1');

      expect(tx.backlogGoal.create).toHaveBeenCalledWith({
        data: {
          categoryId: 'cat-1',
          title: 'Estudar Docker',
          description: 'Trilha',
          notes: 'Ver vídeo',
          type: GoalType.QUANTITY,
          priority: GoalPriority.HIGH,
          targetValue: 4,
        },
        include: { category: true },
      });
      expect(tx.goal.update).toHaveBeenCalledWith({
        where: { id: 'goal-1' },
        data: {
          postponedAt: expect.any(Date),
          status: GoalStatus.PENDING,
          completedAt: null,
        },
      });
      expect(tx.goal.delete).not.toHaveBeenCalled();
      expect(result).toEqual({ id: 'bl-1' });
    });

    it('em semana em planejamento deve remover a meta da semana', async () => {
      vi.mocked(prismaService.goal.findUnique).mockResolvedValue({
        ...goal,
        week: { status: WeekStatus.DRAFT },
      } as any);
      const tx = mockTransaction();

      await service.moveToBacklog('goal-1');

      expect(tx.goal.delete).toHaveBeenCalledWith({ where: { id: 'goal-1' } });
      expect(tx.goal.update).not.toHaveBeenCalled();
    });

    it('deve recusar meta inexistente, de semana fechada ou já movida', async () => {
      vi.mocked(prismaService.goal.findUnique).mockResolvedValue(null);
      await expect(service.moveToBacklog('x')).rejects.toThrow(NotFoundException);

      vi.mocked(prismaService.goal.findUnique).mockResolvedValue({
        ...goal,
        week: { status: WeekStatus.CLOSED },
      } as any);
      await expect(service.moveToBacklog('goal-1')).rejects.toThrow(ConflictException);

      vi.mocked(prismaService.goal.findUnique).mockResolvedValue({
        ...goal,
        postponedAt: new Date(),
        week: { status: WeekStatus.ACTIVE },
      } as any);
      await expect(service.moveToBacklog('goal-1')).rejects.toThrow(ConflictException);
      expect(prismaService.$transaction).not.toHaveBeenCalled();
    });

    it('deve bloquear registro de progresso em meta movida para o backlog', async () => {
      vi.mocked(prismaService.goal.findUnique).mockResolvedValue({
        ...goal,
        postponedAt: new Date(),
        week: { status: WeekStatus.ACTIVE },
      } as any);

      await expect(service.updateProgress('goal-1', { currentValue: 3 })).rejects.toThrow(
        ConflictException,
      );
      expect(prismaService.goal.update).not.toHaveBeenCalled();
    });
  });
});
