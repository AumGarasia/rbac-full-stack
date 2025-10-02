import { ApiProperty } from '@nestjs/swagger';
import { OrganizationDto } from './organization.dto';

export class UserDto {
  @ApiProperty() id!: string;
  @ApiProperty() username!: string;
  @ApiProperty() role!: 'Owner' | 'Admin' | 'Viewer';
  @ApiProperty({ type: () => OrganizationDto }) org!: OrganizationDto;
}
