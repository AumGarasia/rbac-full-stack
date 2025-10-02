import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { OrgsService } from "../orgs/orgs.service";
import { UsersService } from "../users/users.service";

@Injectable()
export class SeedService implements OnModuleInit{
    constructor(private orgs: OrgsService, private users: UsersService) {}

    async onModuleInit() {
        if ((await this.users.count()) > 0) return;

        const root = await this.orgs.ensure('ACME Corp', null);
        const child = await this.orgs.ensure('ACME Subsidiary', root);

        await this.users.createUser('owner', 'Owner@123', 'Owner', root);
        await this.users.createUser('Admin', 'Admin@123', 'Admin', root);
        await this.users.createUser('Viewer', 'Viewer@123', 'Viewer', child);

        Logger.log('Seeded default orgs and users ( Owner / Admin / Viewer ).');
    }
}