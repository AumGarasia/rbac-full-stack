import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { CurrentUser } from '../common/common-user.decorator';
import { OrgsService } from './orgs.service';
import { computeOrgScope } from '../rbac/scope.util';
import { Role } from '@secure-tasks/auth';

@Controller('orgs')
@UseGuards(JwtAuthGuard)
export class OrgsController {
    constructor(private orgs: OrgsService) {}

    @Get()
    async list(@CurrentUser() user: { orgId: string, role: Role})
    {
        const ids = await computeOrgScope(user.orgId, user.role, this.orgs);
        return this.orgs.findByIds(ids);
    }
}