import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export const TASK_STATUS = ['todo', 'in-progress', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUS)[number];

export const TASK_CATEGORY = ['Work', 'Personal'] as const;
export type TaskCategory = (typeof TASK_CATEGORY)[number];

export class CreateTaskDto {
  @ApiProperty({ example: 'New Task' })
  @IsString()
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ enum: TASK_STATUS, example: 'todo' })
  @IsOptional()
  @IsIn(TASK_STATUS as readonly string[])
  status?: TaskStatus;

  @ApiPropertyOptional({ enum: TASK_CATEGORY, example: 'Work' })
  @IsOptional()
  @IsIn(TASK_CATEGORY as readonly string[])
  category?: TaskCategory;

  @ApiPropertyOptional({ description: 'Target org UUID (defaults to caller org)' })
  @IsOptional()
  @IsUUID()
  orgId?: string;

  @ApiPropertyOptional({ description: 'Override owner by username (Admin/Owner use-case)' })
  @IsOptional()
  @IsString()
  ownerUsername?: string;
}
