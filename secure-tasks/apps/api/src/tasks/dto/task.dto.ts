import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrganizationDto } from '../../common/dto/organization.dto';
import { UserDto } from '../../common/dto/user.dto';

export class TaskDto {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiPropertyOptional({ nullable: true }) description!: string | null;
  @ApiProperty({ enum: ['todo', 'in-progress', 'done'] }) status!: 'todo'|'in-progress'|'done';
  @ApiPropertyOptional({ enum: ['Work', 'Personal'], nullable: true }) category?: 'Work'|'Personal'|null;
  @ApiProperty({ type: () => UserDto }) owner!: UserDto;
  @ApiProperty({ type: () => OrganizationDto }) org!: OrganizationDto;
  @ApiProperty() createdAt!: Date;
  @ApiProperty() updatedAt!: Date;
}
