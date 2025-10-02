import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { CreateTaskDto } from './create-task.dto';
import { UpdateTaskDto } from './update-task.dto';
import { TasksService } from './tasks.service';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Roles } from '@secure-tasks/auth';
import { RolesGuard } from '../rbac/rbac.guard';
import { CurrentUser } from '../common/common-user.decorator';
import { ApiBearerAuth, ApiOkResponse, ApiCreatedResponse, ApiNoContentResponse, ApiTags, getSchemaPath, ApiBadRequestResponse, ApiUnauthorizedResponse, ApiForbiddenResponse, ApiNotFoundResponse } from '@nestjs/swagger';
import { TaskDto } from './dto/task.dto';
import { PaginatedDto } from '../common/dto/paginated.dto';


@Controller('tasks')
@ApiBearerAuth('bearer')
@ApiTags('tasks')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TasksController {
    constructor(private tasks: TasksService) {}

    @Get()
    @ApiOkResponse({
        description: 'List tasks (optionally filter by orgId)',
        schema: {
          type: 'array',
          items: { $ref: getSchemaPath(TaskDto) },
          example: [
            { id: 't1', title: 'Set up billing', status: 'todo', category: 'Work',
              org: { id: 'org1', name: 'ACME Corp', parentId: null },
              owner: { id: 'u1', username: 'admin', role: 'Admin', org: { id: 'org1', name: 'ACME Corp', parentId: null } },
              createdAt: '2025-10-02T06:00:00.000Z', updatedAt: '2025-10-02T06:00:00.000Z'
            }
          ],
        },
      })
    @ApiUnauthorizedResponse({ description: 'Missing/invalid token' })
    @ApiForbiddenResponse({ description: 'Org not in scope' })
    @Roles('Viewer')    // Anyone with roles >= Viewer can read
    list(@CurrentUser() user: any)
    {
        return this.tasks.list(user);
    }

    @Post()
    @ApiCreatedResponse({
        description: 'Created task',
        type: TaskDto,
        schema: {
          example: {
            id: 't2', title: 'Draft security policy', status: 'in-progress', category: 'Work',
            org: { id: 'org1', name: 'ACME Corp', parentId: null },
            owner: { id: 'u1', username: 'admin', role: 'Admin', org: { id: 'org1', name: 'ACME Corp', parentId: null } },
            createdAt: '2025-10-02T06:05:00.000Z', updatedAt: '2025-10-02T06:05:00.000Z'
          },
        },
      })
    @ApiBadRequestResponse({ description: 'Validation error' })
    @Roles('Admin')     // Admin/Owner can create tasks
    create(@CurrentUser() user: any, @Body() dto: CreateTaskDto)
    {
        return this.tasks.create(user, dto);
    }

    @Put(':id')
    @ApiOkResponse({
        description: 'Updated task',
        type: TaskDto,
      })
    @ApiNotFoundResponse({ description: 'Task not found' })
    @Roles('Admin')     // Admin/Owner can update tasks
    update(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateTaskDto)
    {
        return this.tasks.update(user, id, dto);
    }

    @Delete(':id')
    @ApiNoContentResponse({ description: 'Deleted' })
    @Roles('Admin')     // Admin/Owner can delete tasks
    delete(@CurrentUser() user: any, @Param('id') id: string)
    {
        return this.tasks.remove(user, id);
    }

}