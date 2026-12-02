import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BacklogGoal, Goal } from '@prisma/client';
import { AddToWeekDto } from './dto/add-to-week.dto.js';
import { CreateBacklogGoalDto } from './dto/create-backlog-goal.dto.js';
import { UpdateBacklogGoalDto } from './dto/update-backlog-goal.dto.js';
import { BacklogGoalsService } from './backlog-goals.service.js';

@ApiTags('Backlog Goals')
@Controller('backlog-goals')
export class BacklogGoalsController {
  constructor(private readonly backlogGoalsService: BacklogGoalsService) {}

  @Get()
  @ApiOperation({ summary: 'Lista as metas guardadas no backlog' })
  @ApiResponse({ status: 200, description: 'Lista de metas do backlog' })
  async findAll(): Promise<BacklogGoal[]> {
    return this.backlogGoalsService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Guarda uma nova meta no backlog' })
  @ApiResponse({ status: 201, description: 'Meta criada no backlog' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 404, description: 'Categoria não encontrada' })
  async create(@Body() dto: CreateBacklogGoalDto): Promise<BacklogGoal> {
    return this.backlogGoalsService.create(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Busca uma meta do backlog pelo UUID' })
  @ApiResponse({ status: 200, description: 'Meta encontrada' })
  @ApiResponse({ status: 404, description: 'Meta do backlog não encontrada' })
  async findById(@Param('id') id: string): Promise<BacklogGoal> {
    return this.backlogGoalsService.findById(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edita uma meta do backlog' })
  @ApiResponse({ status: 200, description: 'Meta atualizada' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 404, description: 'Meta ou categoria não encontrada' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateBacklogGoalDto,
  ): Promise<BacklogGoal> {
    return this.backlogGoalsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Exclui uma meta do backlog' })
  @ApiResponse({ status: 200, description: 'Meta excluída' })
  @ApiResponse({ status: 404, description: 'Meta do backlog não encontrada' })
  async remove(@Param('id') id: string): Promise<BacklogGoal> {
    return this.backlogGoalsService.remove(id);
  }

  @Post(':id/add-to-week')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Adiciona a meta do backlog a uma semana aberta e a remove do backlog',
  })
  @ApiResponse({ status: 200, description: 'Meta criada na semana' })
  @ApiResponse({ status: 400, description: 'Categoria da meta está inativa' })
  @ApiResponse({ status: 404, description: 'Meta do backlog ou semana não encontrada' })
  @ApiResponse({ status: 409, description: 'Semana fechada' })
  async addToWeek(@Param('id') id: string, @Body() dto: AddToWeekDto): Promise<Goal> {
    return this.backlogGoalsService.addToWeek(id, dto.weekId);
  }
}
