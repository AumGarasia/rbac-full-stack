import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial } from 'typeorm';

import { OrgsService } from '../orgs/orgs.service';
import { UsersService } from '../users/users.service';
import { Task } from '../tasks/task.entity';

@Injectable()
export class SeedService implements OnModuleInit {
  constructor(
    private orgs: OrgsService,
    private users: UsersService,
    @InjectRepository(Task) private tasks: Repository<Task>,
  ) {}

  async onModuleInit() {
    const root = await this.orgs.ensure('ACME Corp', null);
    const child = await this.orgs.ensure('ACME Subsidiary', root);

    const hasUsers = (await this.users.count()) > 0;
    if (!hasUsers) {
      await this.users.createUser('Owner', 'Owner@123', 'Owner', root);
      await this.users.createUser('Admin', 'Admin@123', 'Admin', root);
      await this.users.createUser('Viewer', 'Viewer@123', 'Viewer', child);
      Logger.log('Seeded default users (Owner / Admin / Viewer).');
    }

    const ownerUser =
      (await this.users.findByUsername('owner')) ||
      (await this.users.findByUsername('Owner'));
    const adminUser =
      (await this.users.findByUsername('admin')) ||
      (await this.users.findByUsername('Admin'));

    // 3) Seed tasks only if none exist
    const hasTasks = (await this.tasks.count()) > 0;
    if (!hasTasks) {
    const creator = adminUser || ownerUser; // fall back if one is missing
    if (!creator) {
        Logger.warn('No admin/owner user found to assign as task owner; skipping task seed.');
        return;
    }

    const rootTasks: DeepPartial<Task>[] = [
        {
          title: 'Set up billing',
          description: 'Connect Stripe and configure invoicing for enterprise customers.',
          status: 'todo',
          category: 'Work',
          org: root,
          owner: creator as any,
        },
        {
          title: 'Draft security policy',
          description: 'Initial version of the security & privacy policy for ACME Corp.',
          status: 'in-progress',
          category: 'Work',
          org: root,
          owner: creator as any,
        },
        {
          title: 'Ship v1',
          description: 'Tag 1.0.0 and deploy to production.',
          status: 'done',
          category: 'Work',
          org: root,
          owner: creator as any,
        },
      ];
    
      const childTasks: DeepPartial<Task>[] = [
        {
          title: 'Subsidiary onboarding',
          description: 'Create accounts and roles for subsidiary employees.',
          status: 'todo',
          category: 'Work',
          org: child,
          owner: creator as any,
        },
        {
          title: 'Quarterly planning',
          description: 'Prepare OKRs for ACME Subsidiary.',
          status: 'in-progress',
          category: 'Work',
          org: child,
          owner: creator as any,
        },
      ];

    await this.tasks.save([...rootTasks, ...childTasks]);
    Logger.log('Seeded sample tasks for ACME Corp and ACME Subsidiary.');
    }

    if (hasUsers && hasTasks) {
      Logger.log('Seed skipped (users and tasks already present).');
    }
  }
}
