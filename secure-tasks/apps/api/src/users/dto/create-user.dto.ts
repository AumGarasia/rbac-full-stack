import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, Matches, MinLength, MaxLength, IsUUID } from 'class-validator';
import { Role } from '@secure-tasks/auth';

export class CreateUserDto {
  @ApiProperty({ example: 'x@example.com' })
  @IsEmail()
  email!: string; // maps to `username`

  @ApiPropertyOptional({ example: 'New Person', description: 'Optional display name' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;

  @ApiProperty({ example: 'StrongPass123!' })
  @IsString()
  @MinLength(10)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, {
    message: 'password must include upper, lower, and a digit',
  })
  password!: string;

  @ApiProperty({ enum: ['Viewer', 'Admin', 'Owner'], example: 'Admin' })
  @IsEnum(['Viewer', 'Admin', 'Owner'] as const)
  role!: Role;

  @ApiProperty({
    required: false,
    description: 'Target org UUID; defaults to actor’s org if omitted',
  })
  @IsOptional()
  @IsUUID('4', { message: 'orgId must be a UUID' })
  orgId?: string;
}
