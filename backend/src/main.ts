import { NestFactory } from '@nestjs/core';
import { API_PREFIX, APP_CONFIG, AppConfig } from './app.config.provider';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix(API_PREFIX);
  app.enableCors();
  app.enableShutdownHooks();
  await app.listen(app.get<AppConfig>(APP_CONFIG).port);
}
bootstrap();
