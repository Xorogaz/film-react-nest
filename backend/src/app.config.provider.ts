import { FactoryProvider, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const APP_CONFIG = Symbol('APP_CONFIG');
export const API_PREFIX = 'api/afisha';

export interface AppConfig {
  database: {
    driver: 'postgres';
    url: string;
    username: string;
    password: string;
  };
  port: number;
}

export const configProvider: FactoryProvider<AppConfig> = {
  provide: APP_CONFIG,
  inject: [ConfigService],
  useFactory: (config: ConfigService): AppConfig => {
    const driver = config.getOrThrow<string>('DATABASE_DRIVER');
    if (driver !== 'postgres') {
      throw new Error('DATABASE_DRIVER must be postgres');
    }

    const port = Number(config.get('PORT', '3000'));
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('PORT must be an integer between 1 and 65535');
    }

    return {
      database: {
        driver,
        url: config.getOrThrow<string>('DATABASE_URL'),
        username: config.getOrThrow<string>('DATABASE_USERNAME'),
        password: config.getOrThrow<string>('DATABASE_PASSWORD'),
      },
      port,
    };
  },
};

@Module({ providers: [configProvider], exports: [APP_CONFIG] })
export class AppConfigModule {}
