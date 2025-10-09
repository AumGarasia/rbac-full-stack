import { Body, ConflictException, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { RolesGuard } from '../rbac/rbac.guard';
import { Roles } from '@secure-tasks/auth';
import { CurrentUser } from '../common/common-user.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import { UserDto } from './dto/user.dto';
import { UsersService } from './users.service';
import { AuditService } from '../audit/audit.service';
import { Organization } from '../orgs/organization.entity';

@ApiTags('users')
@ApiBearerAuth('bearer')
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly audit: AuditService,
  ) {}

  @Post()
  @Roles('Admin') // Owner dominates Admin; both allowed
  @ApiCreatedResponse({ type: UserDto, description: 'User created' })
  @ApiUnauthorizedResponse({ description: 'Missing/invalid token' })
  @ApiForbiddenResponse({ description: 'Insufficient role' })
  async create(
    @CurrentUser() actor: { userId: string; orgId: string; role: string },
    @Body() dto: CreateUserDto,
  ): Promise<UserDto> {
    const existing = await this.users.findByUsername(dto.email);
    if (existing) throw new ConflictException('Email already registered');

    const orgRef = { id: dto.orgId ?? actor.orgId } as Organization;

    const created = await this.users.createUser(
      dto.email,
      dto.password,
      dto.role,
      orgRef,
    );

    await this.audit.log({
      userId: actor.userId,
      action: 'USER_CREATED',
      resourceType: 'User',
      resourceId: created.id,
      metadata: { email: dto.email, role: dto.role, orgId: orgRef.id },
    });

    const createdAt =
      (created as any)?.createdAt
        ? (typeof (created as any).createdAt === 'string'
            ? (created as any).createdAt
            : (created as any).createdAt.toISOString?.() ?? new Date().toISOString())
        : new Date().toISOString();

    const out: UserDto = {
      id: created.id,
      email: created.username,
      role: created.role as any,
      createdAt,
    };

    return out;
  }
}
