import { ApiProperty } from '@nestjs/swagger';

export class HealthDto {
  @ApiProperty() ok!: boolean;
  @ApiProperty() uptime!: number;           // seconds
  @ApiProperty() timestamp!: string;        // ISO
  @ApiProperty({ required: false }) version?: string;
}
