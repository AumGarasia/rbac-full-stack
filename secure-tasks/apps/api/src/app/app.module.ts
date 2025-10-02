import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { OrgsModule } from '../orgs/orgs.module';
import { TasksModule } from '../tasks/tasks.module';
import { AuditModule } from '../audit/audit.module';
import { Organization } from '../orgs/organization.entity';
import { User } from '../users/user.entity';
import { Task } from '../tasks/task.entity';
import { HealthController } from './app.controller';
import { SeedModule } from '../seed/seed.module';

@Module({
  imports: [
    SeedModule,
    ConfigModule.forRoot({ isGlobal: true }),
     TypeOrmModule.forRootAsync(
      {
        inject: [ConfigService],
        useFactory: (cfg: ConfigService) => {
          const type = cfg.get<string>('DB_TYPE', 'sqlite');
          return {
            type: type as any,
            database: 
              type === 'sqlite' ? cfg.get<string>('DB_PATH', 'apps/api/var/dev.sqlite')
              : undefined,
            url: type !== 'sqlite' ? cfg.get<string>('DATABASE_URL') : undefined,
            autoLoadEntities: true,
            synchronize: true, // set to true only in dev, false in production
            logging: false,
          };
        },
      }),
      TypeOrmModule.forFeature([Organization, User, Task]),
      AuthModule,
      UsersModule,
      OrgsModule,
      AuditModule,
      TasksModule,
  ],
  controllers: [HealthController]
})
export class AppModule {}
