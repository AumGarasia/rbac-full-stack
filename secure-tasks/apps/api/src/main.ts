import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);


  app.setGlobalPrefix('api');
  // Security headers
  app.use(helmet({ crossOriginResourcePolicy: false }));

  // CORS (adjust origins as needed)
  app.enableCors({
    origin: ['http://localhost:4200'],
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
  await app.listen(process.env.PORT || 3333);
}

bootstrap();
