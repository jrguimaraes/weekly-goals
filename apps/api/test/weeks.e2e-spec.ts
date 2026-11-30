import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { WeekStatus } from '@prisma/client';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Weeks (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeEach(async () => {
    process.env.DATABASE_URL =
      process.env.DATABASE_URL ??
      'postgresql://postgres:postgres@localhost:5432/weekly_goals?schema=test';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    );
    await app.init();

    prisma = app.get<PrismaService>(PrismaService);
    await prisma.week.deleteMany();
  });

  afterEach(async () => {
    await prisma.week.deleteMany();
    await app.close();
  });

  describe('POST /api/weeks', () => {
    it('deve criar uma semana em DRAFT com intervalo correto de 7 dias e retornar 201', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-09-07' })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.status).toBe('DRAFT');
      expect(response.body.closedAt).toBeNull();

      const startDate = new Date(response.body.startDate);
      const endDate = new Date(response.body.endDate);

      expect(startDate.toISOString().slice(0, 10)).toBe('2026-09-07');
      expect(endDate.toISOString().slice(0, 10)).toBe('2026-09-13');
    });

    it('deve rejeitar criacao com sobreposicao de periodo e retornar 409 Conflict', async () => {
      await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-09-07' })
        .expect(201);

      const response = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-09-10' })
        .expect(409);

      expect(response.body.message).toContain('sobrepõe');
    });

    it('deve rejeitar formato de data invalido e retornar 400 Bad Request', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '07/09/2026' })
        .expect(400);

      expect(response.body.message).toEqual(
        expect.arrayContaining([expect.stringContaining('AAAA-MM-DD')]),
      );
    });

    it('deve rejeitar data de calendario inexistente e retornar 400 Bad Request', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-02-30' })
        .expect(400);

      expect(response.body.message).toContain('Data de calendário inválida');
    });

    it('deve rejeitar payload sem startDate e retornar 400 Bad Request', async () => {
      await request(app.getHttpServer())
        .post('/api/weeks')
        .send({})
        .expect(400);
    });
  });

  describe('GET /api/weeks', () => {
    it('deve listar semanas ordenadas por startDate descendente', async () => {
      await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-09-07' })
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-09-14' })
        .expect(201);

      const response = await request(app.getHttpServer())
        .get('/api/weeks')
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0].startDate).toContain('2026-09-14');
      expect(response.body[1].startDate).toContain('2026-09-07');
    });

    it('deve filtrar semanas por status quando informado', async () => {
      await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-09-07' })
        .expect(201);

      const responseDraft = await request(app.getHttpServer())
        .get('/api/weeks?status=DRAFT')
        .expect(200);

      expect(responseDraft.body).toHaveLength(1);

      const responseActive = await request(app.getHttpServer())
        .get('/api/weeks?status=ACTIVE')
        .expect(200);

      expect(responseActive.body).toHaveLength(0);
    });
  });

  describe('GET /api/weeks/:id', () => {
    it('deve retornar semana por id quando existente', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-09-07' })
        .expect(201);

      const response = await request(app.getHttpServer())
        .get(`/api/weeks/${created.body.id}`)
        .expect(200);

      expect(response.body.id).toBe(created.body.id);
      expect(response.body.status).toBe('DRAFT');
    });

    it('deve retornar 404 quando a semana nao existir', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/weeks/00000000-0000-0000-0000-000000000000')
        .expect(404);

      expect(response.body.message).toContain('não encontrada');
    });
  });

  describe('POST /api/weeks/:id/activate', () => {
    it('deve ativar uma semana em DRAFT com sucesso e retornar 200', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-09-07' })
        .expect(201);

      const response = await request(app.getHttpServer())
        .post(`/api/weeks/${created.body.id}/activate`)
        .expect(200);

      expect(response.body.id).toBe(created.body.id);
      expect(response.body.status).toBe('ACTIVE');

      const inDb = await prisma.week.findUnique({
        where: { id: created.body.id },
      });
      expect(inDb?.status).toBe(WeekStatus.ACTIVE);
    });

    it('deve retornar 404 quando tentar ativar semana inexistente', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/weeks/00000000-0000-0000-0000-000000000000/activate')
        .expect(404);

      expect(response.body.message).toContain('não encontrada');
    });

    it('deve rejeitar reativacao de semana ja ACTIVE e retornar 409 Conflict', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-09-07' })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/api/weeks/${created.body.id}/activate`)
        .expect(200);

      const response = await request(app.getHttpServer())
        .post(`/api/weeks/${created.body.id}/activate`)
        .expect(409);

      expect(response.body.message).toBe('A semana já está ativa.');
    });

    it('deve rejeitar ativacao de semana CLOSED e retornar 409 Conflict', async () => {
      const closedWeek = await prisma.week.create({
        data: {
          startDate: new Date('2026-09-07T00:00:00.000Z'),
          endDate: new Date('2026-09-13T00:00:00.000Z'),
          status: WeekStatus.CLOSED,
          closedAt: new Date(),
        },
      });

      const response = await request(app.getHttpServer())
        .post(`/api/weeks/${closedWeek.id}/activate`)
        .expect(409);

      expect(response.body.message).toBe('Semanas fechadas não podem ser reativadas.');
    });

    it('deve rejeitar ativacao se ja existir outra semana ACTIVE e retornar 409 Conflict', async () => {
      const week1 = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-09-07' })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/api/weeks/${week1.body.id}/activate`)
        .expect(200);

      const week2 = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-09-14' })
        .expect(201);

      const response = await request(app.getHttpServer())
        .post(`/api/weeks/${week2.body.id}/activate`)
        .expect(409);

      expect(response.body.message).toContain('Já existe uma semana ativa no momento');

      const week2InDb = await prisma.week.findUnique({
        where: { id: week2.body.id },
      });
      expect(week2InDb?.status).toBe(WeekStatus.DRAFT);
    });
  });

  describe('Metas recorrentes e exclusao de semanas', () => {
    afterEach(async () => {
      await prisma.week.deleteMany();
      await prisma.recurringGoal.deleteMany();
      await prisma.category.deleteMany();
    });

    async function createRecurring(title: string) {
      const category = await request(app.getHttpServer())
        .post('/api/categories')
        .send({ name: `Categoria ${title}` })
        .expect(201);
      await request(app.getHttpServer())
        .post('/api/recurring-goals')
        .send({ categoryId: category.body.id, title, type: 'BINARY' })
        .expect(201);
      return category.body.id as string;
    }

    it('deve criar semana manualmente ja com as metas recorrentes ativas', async () => {
      await createRecurring('Meditar');

      const week = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-12-01' })
        .expect(201);

      const goals = await prisma.goal.findMany({ where: { weekId: week.body.id } });
      expect(goals.map((g) => g.title)).toEqual(['Meditar']);
    });

    it('deve aplicar recorrentes ausentes em semana ativa sem duplicar e recusar semana fechada', async () => {
      const week = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-12-01' })
        .expect(201);
      await request(app.getHttpServer())
        .post(`/api/weeks/${week.body.id}/activate`)
        .expect(200);

      await createRecurring('Ler');

      const first = await request(app.getHttpServer())
        .post(`/api/weeks/${week.body.id}/recurring-goals/apply`)
        .expect(200);
      expect(first.body).toEqual({ createdCount: 1 });

      const second = await request(app.getHttpServer())
        .post(`/api/weeks/${week.body.id}/recurring-goals/apply`)
        .expect(200);
      expect(second.body).toEqual({ createdCount: 0 });

      await request(app.getHttpServer())
        .post(`/api/weeks/${week.body.id}/close`)
        .expect(200);
      await request(app.getHttpServer())
        .post(`/api/weeks/${week.body.id}/recurring-goals/apply`)
        .expect(409);
    });

    it('deve excluir meta recorrente sem afetar metas ja criadas nas semanas', async () => {
      await createRecurring('Alongar');
      const week = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-12-01' })
        .expect(201);

      const [recurring] = await prisma.recurringGoal.findMany();
      await request(app.getHttpServer())
        .delete(`/api/recurring-goals/${recurring.id}`)
        .expect(200);
      await request(app.getHttpServer())
        .delete(`/api/recurring-goals/${recurring.id}`)
        .expect(404);

      expect(await prisma.recurringGoal.count()).toBe(0);
      const goals = await prisma.goal.findMany({ where: { weekId: week.body.id } });
      expect(goals.map((g) => g.title)).toEqual(['Alongar']);
    });

    it('deve excluir semana em DRAFT com suas metas e recusar semana ativa', async () => {
      await createRecurring('Correr');

      const draft = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-12-01' })
        .expect(201);

      await request(app.getHttpServer())
        .delete(`/api/weeks/${draft.body.id}`)
        .expect(200);
      expect(await prisma.week.findUnique({ where: { id: draft.body.id } })).toBeNull();
      expect(await prisma.goal.count({ where: { weekId: draft.body.id } })).toBe(0);

      const active = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-12-08' })
        .expect(201);
      await request(app.getHttpServer())
        .post(`/api/weeks/${active.body.id}/activate`)
        .expect(200);
      await request(app.getHttpServer())
        .delete(`/api/weeks/${active.body.id}`)
        .expect(409);
    });
  });

  describe('GET /api/weeks/overview', () => {
    afterEach(async () => {
      await prisma.week.deleteMany();
      await prisma.recurringGoal.deleteMany();
      await prisma.category.deleteMany();
    });

    it('deve listar semanas com metricas, usando o relatorio congelado nas fechadas', async () => {
      const category = await request(app.getHttpServer())
        .post('/api/categories')
        .send({ name: 'Overview e2e' })
        .expect(201);

      const week = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-12-01' })
        .expect(201);
      await request(app.getHttpServer())
        .post(`/api/weeks/${week.body.id}/activate`)
        .expect(200);
      const goal = await request(app.getHttpServer())
        .post(`/api/weeks/${week.body.id}/goals`)
        .send({ categoryId: category.body.id, title: 'Ler', type: 'QUANTITY', targetValue: 4 })
        .expect(201);
      await request(app.getHttpServer())
        .patch(`/api/goals/${goal.body.id}/progress`)
        .send({ currentValue: 2 })
        .expect(200);
      await request(app.getHttpServer())
        .post(`/api/weeks/${week.body.id}/close`)
        .expect(200);

      const response = await request(app.getHttpServer())
        .get('/api/weeks/overview')
        .expect(200);

      // Próxima semana (DRAFT, criada no fechamento) vem primeiro
      expect(response.body).toHaveLength(2);
      expect(response.body[0].status).toBe('DRAFT');
      expect(response.body[0].metrics.totalGoals).toBe(0);
      expect(response.body[1].id).toBe(week.body.id);
      expect(response.body[1].metrics).toEqual({
        totalGoals: 1,
        completedGoals: 0,
        completionRate: 0,
        progressRate: 50,
      });
    });
  });

  describe('Validacao de titulo em branco', () => {
    afterEach(async () => {
      await prisma.week.deleteMany();
      await prisma.recurringGoal.deleteMany();
      await prisma.category.deleteMany();
    });

    it('deve rejeitar titulo composto apenas por espacos em metas e metas recorrentes', async () => {
      const category = await request(app.getHttpServer())
        .post('/api/categories')
        .send({ name: 'Validação e2e' })
        .expect(201);

      const week = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-12-01' })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/api/weeks/${week.body.id}/goals`)
        .send({ categoryId: category.body.id, title: '   ', type: 'BINARY' })
        .expect(400);

      await request(app.getHttpServer())
        .post('/api/recurring-goals')
        .send({ categoryId: category.body.id, title: '   ', type: 'BINARY' })
        .expect(400);

      const recurring = await request(app.getHttpServer())
        .post('/api/recurring-goals')
        .send({ categoryId: category.body.id, title: 'Meditar', type: 'BINARY' })
        .expect(201);

      await request(app.getHttpServer())
        .patch(`/api/recurring-goals/${recurring.body.id}`)
        .send({ title: '   ' })
        .expect(400);
    });
  });

  describe('POST /api/weeks/:id/close', () => {
    afterEach(async () => {
      await prisma.week.deleteMany();
      await prisma.recurringGoal.deleteMany();
      await prisma.category.deleteMany();
    });

    it('nao deve inserir metas recorrentes na proxima semana quando ela ja estiver CLOSED', async () => {
      const category = await request(app.getHttpServer())
        .post('/api/categories')
        .send({ name: 'Recorrência e2e' })
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/recurring-goals')
        .send({
          categoryId: category.body.id,
          title: 'Meditar',
          type: 'BINARY',
        })
        .expect(201);

      const weekA = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-12-01' })
        .expect(201);

      const weekB = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-12-08' })
        .expect(201);

      // Fecha a semana B antes da A (fora de ordem cronológica)
      await request(app.getHttpServer())
        .post(`/api/weeks/${weekB.body.id}/activate`)
        .expect(200);
      await request(app.getHttpServer())
        .post(`/api/weeks/${weekB.body.id}/close`)
        .expect(200);

      const goalsInBAfterClose = await prisma.goal.count({
        where: { weekId: weekB.body.id },
      });

      await request(app.getHttpServer())
        .post(`/api/weeks/${weekA.body.id}/activate`)
        .expect(200);
      const closeA = await request(app.getHttpServer())
        .post(`/api/weeks/${weekA.body.id}/close`)
        .expect(200);

      expect(closeA.body.nextWeek.id).toBe(weekB.body.id);

      const goalsInB = await prisma.goal.count({
        where: { weekId: weekB.body.id },
      });
      expect(goalsInB).toBe(goalsInBAfterClose);
    });

    it('deve inserir metas recorrentes na proxima semana quando ela estiver em DRAFT', async () => {
      const category = await request(app.getHttpServer())
        .post('/api/categories')
        .send({ name: 'Recorrência e2e' })
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/recurring-goals')
        .send({
          categoryId: category.body.id,
          title: 'Meditar',
          type: 'BINARY',
        })
        .expect(201);

      const week = await request(app.getHttpServer())
        .post('/api/weeks')
        .send({ startDate: '2026-12-01' })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/api/weeks/${week.body.id}/activate`)
        .expect(200);
      const closeRes = await request(app.getHttpServer())
        .post(`/api/weeks/${week.body.id}/close`)
        .expect(200);

      expect(closeRes.body.nextWeek.status).toBe(WeekStatus.DRAFT);

      const nextGoals = await prisma.goal.findMany({
        where: { weekId: closeRes.body.nextWeek.id },
      });
      expect(nextGoals).toHaveLength(1);
      expect(nextGoals[0].title).toBe('Meditar');
    });
  });
});
