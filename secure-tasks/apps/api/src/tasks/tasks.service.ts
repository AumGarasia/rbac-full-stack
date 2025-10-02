import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Task } from './task.entity';
import { OrgsService } from '../orgs/orgs.service';
import { UsersService } from '../users/users.service';
import { Role } from '@secure-tasks/auth';
import { AuditService } from '../audit/audit.service';
import { computeOrgScope } from '../rbac/scope.util';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private repo: Repository<Task>,
    private orgs: OrgsService,
    private users: UsersService,
    private audit: AuditService,
  ) {}

  private async orgIdsFor(user: { orgId: string; role: Role }) {
    return computeOrgScope(user.orgId, user.role, this.orgs);
  }

  async list(user: { orgId: string; role: Role }, orgId?: string) {
    const ids = await this.orgIdsFor(user);
  
    const where = orgId
      ? (() => {
          if (!ids.includes(orgId)) throw new ForbiddenException('Org not in scope');
          return { org: { id: orgId } };
        })()
      : { org: { id: In(ids) } };
  
    return this.repo.find({
      where,
      order: { createdAt: 'DESC' },
      relations: ['org'],
    });
  }

  async create(
    user: { userId: string; orgId: string; role: Role; username?: string },
    dto: { title: string; description?: string; status?: 'todo'|'in-progress'|'done'; category?: 'Work'|'Personal'; orgId?: string; ownerUsername?: string },
    ) {
    if (user.role === 'Viewer') throw new ForbiddenException('Viewer cannot create tasks');

    const allowed = await this.orgIdsFor(user);
    const targetOrgId = dto.orgId ?? user.orgId;
    if (!allowed.includes(targetOrgId)) throw new ForbiddenException('Org not in scope');

    const ownerUsername = dto.ownerUsername ?? user.username;
    if (!ownerUsername) throw new NotFoundException('Owner username missing');

    const ownerEntity = await this.users.findByUsername(ownerUsername);
    if (!ownerEntity) throw new NotFoundException('Owner user not found');

    const task = this.repo.create({
      title: dto.title,
      description: dto.description ?? null,
      status: dto.status ?? 'todo',
      category: dto.category ?? null,
      owner: { id: ownerEntity.id } as any,
      org:   { id: targetOrgId } as any,
    });
    const saved = await this.repo.save(task);
    await this.audit.log({
      userId: user.userId,
      action: 'CREATE_TASK',
      resourceType: 'Task',
      resourceId: saved.id,
      metadata: { title: saved.title, orgId: saved.org?.id ?? saved['orgId'] },
    });

    const withOrg = await this.repo.findOne({
      where: { id: saved.id },
      relations: ['org'],
    });

    return withOrg!;
  }

  async update(
    user: { userId: string; orgId: string; role: Role },
    id: string,
    dto: Partial<Pick<Task, 'title' | 'description' | 'status' | 'category'>>,
  ) {
    if (user.role === 'Viewer') throw new ForbiddenException('Viewer cannot edit tasks');
    const task = await this.repo.findOne({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');
    const allowed = await this.orgIdsFor(user);
    if (!allowed.includes(task.org.id)) throw new ForbiddenException('Org not in scope');

    Object.assign(task, dto);
    const saved = await this.repo.save(task);
    const withOrg = await this.repo.findOne({
      where: { id: saved.id },
      relations: ['org'],
    });
  
    await this.repo.update({ id }, { status: dto.status });
    await this.audit.log({
      userId: user.userId,
      action: 'UPDATE_TASK',
      resourceType: 'Task',
      resourceId: id,
      metadata: { status: dto.status },
    });
    
    return withOrg!;
  }

  async remove(user: { userId: string; orgId: string; role: Role }, id: string) {
    if (user.role === 'Viewer') throw new ForbiddenException('Viewer cannot delete tasks');
    const task = await this.repo.findOne({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');
    const allowed = await this.orgIdsFor(user);
    if (!allowed.includes(task.org.id)) throw new ForbiddenException('Org not in scope');
    await this.repo.remove(task);
    
    await this.repo.delete({ id });
    await this.audit.log({
      userId: user.userId,
      action: 'DELETE_TASK',
      resourceType: 'Task',
      resourceId: id,
    });
    return { ok: true };
  }
}
