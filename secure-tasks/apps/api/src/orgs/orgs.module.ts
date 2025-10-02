import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from './organization.entity';
import { OrgsService } from './orgs.service';
import { OrgsController } from './orgs.controller';

@Module({
    imports: [TypeOrmModule.forFeature([Organization])],
    providers: [OrgsService],
    controllers: [OrgsController],
    exports: [OrgsService],
})

export class OrgsModule {}