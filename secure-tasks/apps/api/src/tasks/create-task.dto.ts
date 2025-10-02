import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTaskDto {
  @ApiProperty({ maxLength: 120 })
  @IsString()
  @MaxLength(120)
  title!: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ enum: ['Work', 'Personal'] })
  @IsOptional()
  @IsIn(['Work', 'Personal'])
  category?: 'Work' | 'Personal';

  @ApiPropertyOptional({ description: 'Target organization id (Admin/Owner only)' })
  @IsOptional()
  @IsString()
  orgId?: string;
}
