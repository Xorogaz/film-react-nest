import { LoggerService } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { API_PREFIX, APP_CONFIG, AppConfig } from './app.config.provider';
import { AppModule } from './app.module';
import { APP_LOGGER } from './logger/logger.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get<LoggerService>(APP_LOGGER));
  app.setGlobalPrefix(API_PREFIX);
  app.enableCors();
  app.enableShutdownHooks();
  await app.listen(app.get<AppConfig>(APP_CONFIG).port);
}
bootstrap();
