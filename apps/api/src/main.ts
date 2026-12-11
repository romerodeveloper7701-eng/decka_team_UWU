import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

function resolveAllowedOrigins(rawOrigin?: string): string[] {
  const defaultOrigin = ['http://localhost:5173'];
  if (!rawOrigin) {
    return defaultOrigin;
  }

  const parsed = rawOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0 && origin !== '*');

  return parsed.length > 0 ? parsed : defaultOrigin;
}

function resolvePort(rawPort?: string): number {
  const parsed = Number(rawPort);
  if (Number.isInteger(parsed) && parsed > 0 && parsed <= 65535) {
    return parsed;
  }
  return 3001;
}

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  app.getHttpAdapter().getInstance().disable('x-powered-by');
  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const allowedOrigins = resolveAllowedOrigins(
    configService.get<string>('CORS_ORIGIN'),
  );
  app.enableCors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  const host = configService.get<string>('HOST')?.trim() || '127.0.0.1';
  const port = resolvePort(configService.get<string>('PORT'));

  await app.listen(port, host);
  logger.log(`Trackback Sound API listening on http://${host}:${port}/api`);
}

void bootstrap();
