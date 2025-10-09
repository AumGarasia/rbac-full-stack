import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { TASK_STATUS, TASK_CATEGORY, TaskStatus, TaskCategory } from './create-task.dto';

export class UpdateTaskDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiPropertyOptional({ enum: TASK_STATUS })
  @IsOptional()
  @IsIn(TASK_STATUS as readonly string[])
  status?: TaskStatus;

  @ApiPropertyOptional({ enum: TASK_CATEGORY })
  @IsOptional()
  @IsIn(TASK_CATEGORY as readonly string[])
  category?: TaskCategory;
}
