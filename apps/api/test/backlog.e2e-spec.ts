import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Backlog (e2e)', () => {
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
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();

    prisma = app.get<PrismaService>(PrismaService);
    await prisma.week.deleteMany();
    await prisma.backlogGoal.deleteMany();
    await prisma.recurringGoal.deleteMany();
    await prisma.category.deleteMany();
  });

  afterEach(async () => {
    await prisma.week.deleteMany();
    await prisma.backlogGoal.deleteMany();
    await prisma.recurringGoal.deleteMany();
    await prisma.category.deleteMany();
    await app.close();
  });

  async function createCategory(name = 'Estudos'): Promise<string> {
    const res = await request(app.getHttpServer()).post('/api/categories').send({ name }).expect(201);
    return res.body.id as string;
  }

  async function createWeek(startDate: string, activate = false): Promise<string> {
    const res = await request(app.getHttpServer()).post('/api/weeks').send({ startDate }).expect(201);
    if (activate) {
      await request(app.getHttpServer()).post(`/api/weeks/${res.body.id}/activate`).expect(200);
    }
    return res.body.id as string;
  }

  it('deve guardar uma ideia no backlog e adiciona-la a uma semana, removendo-a do backlog', async () => {
    const categoryId = await createCategory();
    const weekId = await createWeek('2026-12-07');

    const created = await request(app.getHttpServer())
      .post('/api/backlog-goals')
      .send({ categoryId, title: '  Curso de Docker ', type: 'BINARY', notes: 'Ver trilha' })
      .expect(201);
    expect(created.body.title).toBe('Curso de Docker');

    const list = await request(app.getHttpServer()).get('/api/backlog-goals').expect(200);
    expect(list.body).toHaveLength(1);

    const added = await request(app.getHttpServer())
      .post(`/api/backlog-goals/${created.body.id}/add-to-week`)
      .send({ weekId })
      .expect(200);
    expect(added.body.weekId).toBe(weekId);
    expect(added.body.notes).toBe('Ver trilha');

    expect(await prisma.backlogGoal.count()).toBe(0);
    const goals = await prisma.goal.findMany({ where: { weekId } });
    expect(goals.map((g) => g.title)).toEqual(['Curso de Docker']);
  });

  it('deve recusar adicionar a semana fechada mantendo a ideia no backlog', async () => {
    const categoryId = await createCategory();
    const closedWeekId = await createWeek('2026-12-07', true);
    await request(app.getHttpServer()).post(`/api/weeks/${closedWeekId}/close`).expect(200);

    const created = await request(app.getHttpServer())
      .post('/api/backlog-goals')
      .send({ categoryId, title: 'Ler livro', type: 'QUANTITY', targetValue: 3 })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/backlog-goals/${created.body.id}/add-to-week`)
      .send({ weekId: closedWeekId })
      .expect(409);

    expect(await prisma.backlogGoal.count()).toBe(1);
  });

  it('deve manter meta movida na semana ativa como nao realizada, bloquear progresso e preservar no relatorio', async () => {
    const categoryId = await createCategory();
    const weekId = await createWeek('2026-12-07', true);

    const done = await request(app.getHttpServer())
      .post(`/api/weeks/${weekId}/goals`)
      .send({ categoryId, title: 'Meta feita', type: 'BINARY' })
      .expect(201);
    const moved = await request(app.getHttpServer())
      .post(`/api/weeks/${weekId}/goals`)
      .send({ categoryId, title: 'Meta adiada', type: 'QUANTITY', targetValue: 4 })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/goals/${done.body.id}/progress`)
      .send({ currentValue: 1 })
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/api/goals/${moved.body.id}/progress`)
      .send({ currentValue: 4 })
      .expect(200);

    const backlogItem = await request(app.getHttpServer())
      .post(`/api/goals/${moved.body.id}/move-to-backlog`)
      .expect(200);
    expect(backlogItem.body.title).toBe('Meta adiada');
    expect(backlogItem.body.targetValue).toBe(4);

    // Continua na semana, marcada, e não aceita mais progresso nem nova movimentação
    const stored = await prisma.goal.findUniqueOrThrow({ where: { id: moved.body.id } });
    expect(stored.postponedAt).not.toBeNull();
    expect(stored.status).toBe('PENDING');
    await request(app.getHttpServer())
      .patch(`/api/goals/${moved.body.id}/progress`)
      .send({ currentValue: 1 })
      .expect(409);
    await request(app.getHttpServer()).post(`/api/goals/${moved.body.id}/move-to-backlog`).expect(409);

    // Conta como não realizada nas métricas, mesmo tendo progresso registrado antes
    const summary = await request(app.getHttpServer()).get(`/api/weeks/${weekId}/summary`).expect(200);
    expect(summary.body.totalGoals).toBe(2);
    expect(summary.body.completedGoals).toBe(1);
    expect(summary.body.progressRate).toBe(50);

    // O relatório preserva a marca
    await request(app.getHttpServer()).post(`/api/weeks/${weekId}/close`).expect(200);
    const report = await request(app.getHttpServer()).get(`/api/weeks/${weekId}/report`).expect(200);
    const snapshotGoal = report.body.goals.find((g: { title: string }) => g.title === 'Meta adiada');
    expect(snapshotGoal.postponedAt).toEqual(expect.any(String));
    expect(snapshotGoal.status).toBe('PENDING');
    expect(report.body.completedGoals).toBe(1);

    // Semana fechada não aceita mais movimentação
    await request(app.getHttpServer()).post(`/api/goals/${done.body.id}/move-to-backlog`).expect(409);
  });

  it('deve apenas remover a meta da semana ao move-la para o backlog em semana em planejamento', async () => {
    const categoryId = await createCategory();
    const weekId = await createWeek('2026-12-07');

    const goal = await request(app.getHttpServer())
      .post(`/api/weeks/${weekId}/goals`)
      .send({ categoryId, title: 'Planejada', type: 'BINARY' })
      .expect(201);

    await request(app.getHttpServer()).post(`/api/goals/${goal.body.id}/move-to-backlog`).expect(200);

    expect(await prisma.goal.count({ where: { weekId } })).toBe(0);
    expect(await prisma.backlogGoal.count()).toBe(1);
  });
});
