import { FactoryProvider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const APP_CONFIG = Symbol('APP_CONFIG');
export const API_PREFIX = 'api/afisha';

export interface AppConfig {
  databaseUrl: string;
  port: number;
}

export const configProvider: FactoryProvider<AppConfig> = {
  provide: APP_CONFIG,
  inject: [ConfigService],
  useFactory: (config: ConfigService): AppConfig => {
    const driver = config.get('DATABASE_DRIVER', 'mongodb');
    if (driver !== 'mongodb') {
      throw new Error('DATABASE_DRIVER must be mongodb');
    }

    const port = Number(config.get('PORT', '3000'));
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('PORT must be an integer between 1 and 65535');
    }

    return {
      databaseUrl: config.getOrThrow<string>('DATABASE_URL'),
      port,
    };
  },
};
