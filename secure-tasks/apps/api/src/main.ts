import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { TaskDto } from './tasks/dto/task.dto';
import { OrganizationDto } from './common/dto/organization.dto';
import { UserDto } from './common/dto/user.dto';
import { PaginatedDto } from './common/dto/paginated.dto';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);


  app.setGlobalPrefix('api');
  // Security headers
  app.use(helmet({ crossOriginResourcePolicy: false }));

  // CORS (adjust origins as needed)
  app.enableCors({
    //origin: ['http://localhost:4200'],
    origin: ['*'],
    credentials: true,
  });

  // Basic rate limiting (120 req/min per IP)
  app.use(
    rateLimit({
      windowMs: 60_000,
      max: 120,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  // Global validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,            // strip unknown props
      forbidNonWhitelisted: true, // 400 on unknown props
      transform: true,            // auto-transform primitives
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('TurboVets Challenge API')
    .setDescription('API Documentation for the TurboVets RBAC Challenge')
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Paste access token from /auth/login'
      },
      'bearer',
    ).build();

    const doc = SwaggerModule.createDocument(app, config, {
      extraModels: [TaskDto, OrganizationDto, UserDto, PaginatedDto],
    });

    SwaggerModule.setup('api/docs', app, doc, {
      swaggerOptions: { persistAuthorization: true, displayRequestDuration: true },
    });

  await app.listen(process.env.PORT || 3333);
}

bootstrap();
