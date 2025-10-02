import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Roles } from '@secure-tasks/auth';
import { RolesGuard } from '../rbac/rbac.guard';
import { CurrentUser } from '../common/common-user.decorator';

@Controller('tasks')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TasksController {
    constructor(private tasks: TasksService) {}

    @Get()
    @Roles('Viewer')    // Anyone with roles >= Viewer can read
    list(@CurrentUser() user: any)
    {
        return this.tasks.list(user);
    }

    // DEBUG: quick ping to confirm route is mounted, guard-protected
    @Get('ping')
    @Roles('Viewer')
    ping(@CurrentUser() user: any) {
        return { ok: true, who: user?.username ?? 'unknown' };
    }

    @Post()
    @Roles('Admin')     // Admin/Owner can create tasks
    create(@CurrentUser() user: any, @Body() dto: any)
    {
        return this.tasks.create(user, dto);
    }

    @Put(':id')
    @Roles('Admin')     // Admin/Owner can update tasks
    update(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: any)
    {
        return this.tasks.update(user, id, dto);
    }

    @Delete(':id')
    @Roles('Admin')     // Admin/Owner can delete tasks
    delete(@CurrentUser() user: any, @Param('id') id: string)
    {
        return this.tasks.remove(user, id);
    }

}