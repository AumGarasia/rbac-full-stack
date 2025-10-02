import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiExtraModels,
  getSchemaPath,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/jwt.guard';
import { Roles } from '@secure-tasks/auth';
import { RolesGuard } from '../rbac/rbac.guard';
import { CurrentUser } from '../common/common-user.decorator';

import { TasksService } from './tasks.service';
import { CreateTaskDto } from './create-task.dto';
import { UpdateTaskDto } from './update-task.dto';
import { TaskDto } from './dto/task.dto';
import { PaginatedDto } from '../common/dto/paginated.dto';

import { ListTasksQuery } from './dto/list-tasks.query';
import { OrgsService } from '../orgs/orgs.service';
import { computeOrgScope } from '../rbac/scope.util';

@Controller('tasks')
@ApiBearerAuth('bearer')
@ApiTags('tasks')
@ApiExtraModels(PaginatedDto, TaskDto)
@UseGuards(JwtAuthGuard, RolesGuard)
export class TasksController {
  constructor(
    private readonly tasks: TasksService,
    private readonly orgs: OrgsService,
  ) {}

  /**
   * GET /tasks — paginated & filterable
   * Accepts: orgId, status, q, skip, take
   * Returns: { items: TaskDto[], total, skip, take }
   */
  @Get()
  @ApiOkResponse({
    description: 'Paginated tasks (filtered by optional orgId/status/q)',
    schema: {
      allOf: [{ $ref: getSchemaPath(PaginatedDto) }],
      properties: {
        items: {
          type: 'array',
          items: { $ref: getSchemaPath(TaskDto) },
        },
        total: { type: 'number', example: 42 },
        skip: { type: 'number', example: 0 },
        take: { type: 'number', example: 50 },
      },
      example: {
        items: [
          {
            id: 't1',
            title: 'Set up billing',
            description: 'Connect Stripe…',
            status: 'todo',
            category: 'Work',
            org: { id: 'org1', name: 'ACME Corp', parentId: null },
            owner: { id: 'u1', username: 'Admin', role: 'Admin' },
            createdAt: '2025-10-02T06:00:00.000Z',
            updatedAt: '2025-10-02T06:00:00.000Z',
          },
        ],
        total: 1,
        skip: 0,
        take: 50,
      },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing/invalid token' })
  @ApiForbiddenResponse({ description: 'Org not in scope' })
  @Roles('Viewer') // anyone >= Viewer may read
  async list(@CurrentUser() user: any, @Query() query: ListTasksQuery) {
    const inScopeOrgIds = await computeOrgScope(user.orgId, user.role, this.orgs);
    const targetOrgIds = query.orgId
      ? inScopeOrgIds.filter((id) => id === query.orgId)
      : inScopeOrgIds;

      return this.tasks.listFiltered(user, {
        orgIds: targetOrgIds,
        status: query.status,
        q: (query.q ?? '').trim() || undefined,
        skip: query.skip ?? 0,
        take: query.take ?? 50,
        sortBy: query.sortBy ?? 'createdAt',
        sortDir: query.sortDir ?? 'DESC',
      });      
  }

  @Post()
  @ApiCreatedResponse({
    description: 'Created task',
    type: TaskDto,
    schema: {
      example: {
        id: 't2',
        title: 'Draft security policy',
        status: 'in-progress',
        category: 'Work',
        org: { id: 'org1', name: 'ACME Corp', parentId: null },
        owner: { id: 'u1', username: 'Admin', role: 'Admin' },
        createdAt: '2025-10-02T06:05:00.000Z',
        updatedAt: '2025-10-02T06:05:00.000Z',
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Validation error' })
  @Roles('Admin') // Admin/Owner can create tasks
  create(@CurrentUser() user: any, @Body() dto: CreateTaskDto) {
    return this.tasks.create(user, dto);
  }

  @Put(':id')
  @ApiOkResponse({ description: 'Updated task', type: TaskDto })
  @ApiNotFoundResponse({ description: 'Task not found' })
  @Roles('Admin') // Admin/Owner can update tasks
  update(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasks.update(user, id, dto);
  }

  @Delete(':id')
  @ApiOkResponse({
    description: 'Deleted',
    schema: { example: { ok: true } },
  })
  @Roles('Admin') // Admin/Owner can delete tasks
  delete(@CurrentUser() user: any, @Param('id') id: string) {
    return this.tasks.remove(user, id);
  }
}
