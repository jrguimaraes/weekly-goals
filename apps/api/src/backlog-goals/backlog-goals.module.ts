import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { BacklogGoalsController } from './backlog-goals.controller.js';
import { BacklogGoalsService } from './backlog-goals.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [BacklogGoalsController],
  providers: [BacklogGoalsService],
  exports: [BacklogGoalsService],
})
export class BacklogGoalsModule {}
