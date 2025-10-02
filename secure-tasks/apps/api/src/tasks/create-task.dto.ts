import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateTaskDto {
  @IsString()
  @MaxLength(120)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsIn(['Work', 'Personal'])
  category?: 'Work' | 'Personal';

  @IsOptional()
  @IsString()
  orgId?: string; // when Admin/Owner targets child orgs
}
