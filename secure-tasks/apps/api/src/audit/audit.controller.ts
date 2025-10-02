import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Roles } from '@secure-tasks/auth';
import { RolesGuard } from '../rbac/rbac.guard';

@Controller('audit-log')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditController {
  constructor(private audit: AuditService) {}
  @Get()
  @Roles('Admin') // Owner dominates Admin, so both can access
  list() {
    return this.audit.list();
  }
}
