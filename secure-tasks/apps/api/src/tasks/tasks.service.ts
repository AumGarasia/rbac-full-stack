import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, FindOptionsWhere, Like } from 'typeorm';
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
      relations: ['org'], // safe even if org is eager; explicit is fine
    });
  }

  async create(
    user: { userId: string; orgId: string; role: Role; username?: string },
    dto: {
      title: string;
      description?: string;
      status?: 'todo' | 'in-progress' | 'done';
      category?: 'Work' | 'Personal';
      orgId?: string;
      ownerUsername?: string;
    },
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
      org: { id: targetOrgId } as any,
    });
    const saved = await this.repo.save(task);

    await this.audit.log({
      userId: user.userId,
      action: 'CREATE_TASK',
      resourceType: 'Task',
      resourceId: saved.id,
      metadata: { title: saved.title, orgId: saved.org?.id ?? (saved as any)['orgId'] },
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

    // make sure org is loaded for scope check even if eager is removed later
    const task = await this.repo.findOne({ where: { id }, relations: ['org'] });
    if (!task) throw new NotFoundException('Task not found');

    const allowed = await this.orgIdsFor(user);
    if (!allowed.includes(task.org.id)) throw new ForbiddenException('Org not in scope');

    Object.assign(task, dto);
    const saved = await this.repo.save(task); // single write is enough

    await this.audit.log({
      userId: user.userId,
      action: 'UPDATE_TASK',
      resourceType: 'Task',
      resourceId: id,
      metadata: { status: dto.status ?? saved.status },
    });

    return saved; // already has org due to relations in the findOne above (and eager)
  }

  async remove(user: { userId: string; orgId: string; role: Role }, id: string) {
    if (user.role === 'Viewer') throw new ForbiddenException('Viewer cannot delete tasks');

    // ensure org loaded for scope check
    const task = await this.repo.findOne({ where: { id }, relations: ['org'] });
    if (!task) throw new NotFoundException('Task not found');

    const allowed = await this.orgIdsFor(user);
    if (!allowed.includes(task.org.id)) throw new ForbiddenException('Org not in scope');

    await this.repo.remove(task); // single delete; avoid extra this.repo.delete({ id })

    await this.audit.log({
      userId: user.userId,
      action: 'DELETE_TASK',
      resourceType: 'Task',
      resourceId: id,
    });
    return { ok: true };
  }

  async listFiltered(
    _user: any,
    q: {
      orgIds: string[];
      status?: 'todo'|'in-progress'|'done';
      q?: string;
      skip?: number;
      take?: number;
      sortBy?: 'createdAt'|'updatedAt'|'title'|'status'|'category';
      sortDir?: 'ASC'|'DESC';
    }
  ) {
    const where: FindOptionsWhere<Task>[] = [];
    const base: FindOptionsWhere<Task> = {};
    if (q.status) base.status = q.status;
  
    for (const orgId of q.orgIds) {
      const clause: FindOptionsWhere<Task> = { ...base, org: { id: orgId } as any };
      if (q.q) {
        where.push({ ...clause, title: Like(`%${q.q}%`) });
        where.push({ ...clause, category: (Like(`%${q.q}%`) as any) });
      } else {
        where.push(clause);
      }
    }
  
    const take = Math.min(q.take ?? 50, 200);
    const skip = q.skip ?? 0;
    const sortBy = q.sortBy ?? 'createdAt';
    const sortDir = q.sortDir ?? 'DESC';
  
    const [items, total] = await this.repo.findAndCount({
      where,
      relations: { org: true }, // owner eager via entity
      order: { [sortBy]: sortDir },
      take,
      skip,
    });
  
    return { items, total, skip, take };
  }
}  