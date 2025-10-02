import { Module } from '@nestjs/common';
import { OrgsModule } from '../orgs/orgs.module';
import { UsersModule } from '../users/users.module';
import { SeedService } from './seed.service';

@Module({
    imports: [OrgsModule, UsersModule],
    providers: [SeedService],
    exports: [SeedService],
})

export class SeedModule {}