import { Module } from '@nestjs/common';
import { createConnection } from 'mongoose';
import { APP_CONFIG, AppConfig, configProvider } from '../app.config.provider';
import { FilmsRepository, MONGO_CONNECTION } from './films.repository';

@Module({
  providers: [
    configProvider,
    {
      provide: MONGO_CONNECTION,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) =>
        createConnection(config.databaseUrl, {
          serverSelectionTimeoutMS: 5000,
        }).asPromise(),
    },
    FilmsRepository,
  ],
  exports: [APP_CONFIG, FilmsRepository],
})
export class RepositoryModule {}
