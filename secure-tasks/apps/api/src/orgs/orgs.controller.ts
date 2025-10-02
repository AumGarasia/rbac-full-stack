import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { CurrentUser } from '../common/common-user.decorator';
import { OrgsService } from './orgs.service';
import { computeOrgScope } from '../rbac/scope.util';
import { Role } from '@secure-tasks/auth';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { OrganizationDto } from '../common/dto/organization.dto';

@ApiTags('orgs')
@ApiBearerAuth('bearer')
@Controller('orgs')
@UseGuards(JwtAuthGuard)
export class OrgsController {
  constructor(private orgs: OrgsService) {}

  @Get()
  @ApiOkResponse({
    description: 'Organizations accessible to the current user (based on role & scope).',
    type: OrganizationDto,
    isArray: true,
    schema: {
      example: [
        { id: 'org_root', name: 'ACME Corp', parentId: null },
        { id: 'org_child', name: 'ACME Subsidiary', parentId: 'org_root' },
      ],
    },
  })
  async list(@CurrentUser() user: { orgId: string; role: Role }) {
    const ids = await computeOrgScope(user.orgId, user.role, this.orgs);
    return this.orgs.findByIds(ids);
  }
}