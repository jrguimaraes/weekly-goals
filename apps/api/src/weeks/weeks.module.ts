import { Module } from '@nestjs/common';
import { MetricsModule } from '../metrics/metrics.module.js';
import { ReportsModule } from '../reports/reports.module.js';
import { WeeksController } from './weeks.controller.js';
import { WeeksAutoCloseService } from './weeks-auto-close.service.js';
import { WeeksService } from './weeks.service.js';

@Module({
  imports: [MetricsModule, ReportsModule],
  controllers: [WeeksController],
  providers: [WeeksService, WeeksAutoCloseService],
  exports: [WeeksService],
})
export class WeeksModule {}
