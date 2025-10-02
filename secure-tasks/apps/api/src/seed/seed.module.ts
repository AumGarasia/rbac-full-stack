import { Module } from '@nestjs/common';
import { OrgsModule } from '../orgs/orgs.module';
import { UsersModule } from '../users/users.module';
import { SeedService } from './seed.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Task } from '../tasks/task.entity';

@Module({
    imports: [
        TypeOrmModule.forFeature([Task]),
        OrgsModule, 
        UsersModule],
    providers: [SeedService],
    exports: [SeedService],
})

export class SeedModule {}