import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like, Between } from 'typeorm';
import { AuditAction, AuditActions, AuditLog } from './audit-log.entity';

export type AuditLogInput = {
  userId: string;
  action: AuditAction | string;
  resourceType: string;
  resourceId: string;
  metadata?: Record<string, any> | null;
};

@Injectable()
export class AuditService {
  constructor(@InjectRepository(AuditLog) private readonly repo: Repository<AuditLog>) {}

  async log(input: AuditLogInput): Promise<void> {
    // optional runtime check for action
    if (!AuditActions.includes(input.action as AuditAction)) {
      Logger.warn(`[AUDIT] Unknown action "${input.action}" — storing as text`);
    }
    const row = this.repo.create({ ...input, action: input.action as AuditAction });
    await this.repo.save(row);
    Logger.log(`[AUDIT] ${row.action} ${row.resourceType}:${row.resourceId} by ${row.userId}`);
  }

  async list(params: {
    from?: Date;
    to?: Date;
    userId?: string;
    action?: string;
    resourceType?: string;
    resourceId?: string;
    q?: string;
    skip?: number;
    take?: number;
  }) {
    const where: FindOptionsWhere<AuditLog> = {};
    if (params.userId) where.userId = params.userId;
    if (params.action) where.action = params.action as any;
    if (params.resourceType) where.resourceType = params.resourceType;
    if (params.resourceId) where.resourceId = params.resourceId;

    const dateWhere =
      params.from && params.to
        ? { timestamp: Between(params.from, params.to) }
        : params.from
        ? { timestamp: Between(params.from, new Date()) }
        : params.to
        ? { timestamp: Between(new Date(0), params.to) }
        : {};

    // SQLite fuzzy via Like
    const fuzzy = params.q
      ? [
          { ...where, ...dateWhere, resourceType: Like(`%${params.q}%`) },
          { ...where, ...dateWhere, resourceId: Like(`%${params.q}%`) },
          { ...where, ...dateWhere, action: params.q.toUpperCase() as any },
        ]
      : [{ ...where, ...dateWhere }];

    const take = Math.min(params.take ?? 50, 200);
    const skip = params.skip ?? 0;

    const [items, total] = await this.repo.findAndCount({
      where: fuzzy,
      order: { timestamp: 'DESC' },
      skip,
      take,
    });

    return { items, total, skip, take };
  }
}
