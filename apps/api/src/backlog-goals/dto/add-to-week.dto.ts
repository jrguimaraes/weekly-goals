import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

export class AddToWeekDto {
  @ApiProperty({
    description: 'UUID da semana (em planejamento ou ativa) que receberá a meta',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsNotEmpty({ message: 'weekId é obrigatório' })
  @IsUUID('4', { message: 'weekId deve ser um UUID válido' })
  weekId!: string;
}
