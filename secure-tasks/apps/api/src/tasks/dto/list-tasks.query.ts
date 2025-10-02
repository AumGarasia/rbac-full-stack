import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ListTasksQuery {
  @ApiPropertyOptional({ description: 'Filter by org id (must be within user scope)' })
  @IsOptional() @IsUUID()
  orgId?: string;

  @ApiPropertyOptional({ enum: ['todo','in-progress','done'] })
  @IsOptional() @IsIn(['todo','in-progress','done'])
  status?: 'todo'|'in-progress'|'done';

  @ApiPropertyOptional({ description: 'Search in title/category (contains)' })
  @IsOptional() @IsString()
  q?: string;

  @ApiPropertyOptional({ enum: ['createdAt','updatedAt','title','status','category'], default: 'createdAt' })
  @IsOptional() @IsIn(['createdAt','updatedAt','title','status','category'])
  sortBy?: 'createdAt'|'updatedAt'|'title'|'status'|'category';

  @ApiPropertyOptional({ enum: ['ASC','DESC'], default: 'DESC' })
  @IsOptional() @IsIn(['ASC','DESC'])
  sortDir?: 'ASC'|'DESC';

  @ApiPropertyOptional({ default: 0 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0)
  skip?: number;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  take?: number;
}
