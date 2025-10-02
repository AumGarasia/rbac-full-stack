import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { HealthDto } from '../common/dto/health.dto';

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOkResponse({
    type: HealthDto,
    schema: {
      example: {
        ok: true,
        uptime: 123.45,
        timestamp: '2025-10-02T07:00:00.000Z',
        version: '1.0.0'
      }
    }
  })
  health(): HealthDto {
    return {
      ok: true,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version
    };
  }
}
