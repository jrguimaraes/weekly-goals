import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BacklogGoalsController } from './backlog-goals.controller.js';
import { BacklogGoalsService } from './backlog-goals.service.js';

describe('BacklogGoalsController', () => {
  let controller: BacklogGoalsController;
  let service: BacklogGoalsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BacklogGoalsController],
      providers: [
        {
          provide: BacklogGoalsService,
          useValue: {
            findAll: vi.fn(),
            findById: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            remove: vi.fn(),
            addToWeek: vi.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get(BacklogGoalsController);
    service = module.get(BacklogGoalsService);
  });

  it('deve delegar as operações ao service', async () => {
    vi.mocked(service.findAll).mockResolvedValue([{ id: 'bl-1' } as any]);
    expect(await controller.findAll()).toEqual([{ id: 'bl-1' }]);

    const dto = { categoryId: 'c', title: 'T', type: 'BINARY' } as any;
    vi.mocked(service.create).mockResolvedValue({ id: 'bl-1' } as any);
    await controller.create(dto);
    expect(service.create).toHaveBeenCalledWith(dto);

    vi.mocked(service.update).mockResolvedValue({ id: 'bl-1' } as any);
    await controller.update('bl-1', { title: 'N' });
    expect(service.update).toHaveBeenCalledWith('bl-1', { title: 'N' });

    vi.mocked(service.remove).mockResolvedValue({ id: 'bl-1' } as any);
    await controller.remove('bl-1');
    expect(service.remove).toHaveBeenCalledWith('bl-1');
  });

  it('deve adicionar a meta à semana informada', async () => {
    vi.mocked(service.addToWeek).mockResolvedValue({ id: 'g-1' } as any);

    const result = await controller.addToWeek('bl-1', { weekId: 'w-1' });

    expect(service.addToWeek).toHaveBeenCalledWith('bl-1', 'w-1');
    expect(result).toEqual({ id: 'g-1' });
  });
});
