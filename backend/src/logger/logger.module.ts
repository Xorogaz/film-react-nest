import { LoggerService, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DevLogger } from './dev.logger';
import { JsonLogger } from './json.logger';
import { TskvLogger } from './tskv.logger';

export const APP_LOGGER = Symbol('APP_LOGGER');

@Module({
  providers: [
    DevLogger,
    JsonLogger,
    TskvLogger,
    {
      provide: APP_LOGGER,
      inject: [ConfigService, DevLogger, JsonLogger, TskvLogger],
      useFactory: (
        config: ConfigService,
        devLogger: DevLogger,
        jsonLogger: JsonLogger,
        tskvLogger: TskvLogger,
      ): LoggerService => {
        switch (config.get<string>('LOG_FORMAT', 'dev')) {
          case 'dev':
            return devLogger;
          case 'json':
            return jsonLogger;
          case 'tskv':
            return tskvLogger;
          default:
            throw new Error('LOG_FORMAT must be dev, json, or tskv');
        }
      },
    },
  ],
  exports: [APP_LOGGER],
})
export class LoggerModule {}
