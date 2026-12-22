import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_CONFIG, AppConfig, AppConfigModule } from '../app.config.provider';
import { Film } from '../films/entities/film.entity';
import { Schedule } from '../films/entities/schedule.entity';
import { AppRepository } from './app.repository';
import { FilmsRepository } from './films.repository';

@Module({
  imports: [
    AppConfigModule,
    TypeOrmModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [APP_CONFIG],
      useFactory: ({ database }: AppConfig) => {
        const url = new URL(database.url);
        url.username = encodeURIComponent(database.username);
        url.password = encodeURIComponent(database.password);
        return {
          type: database.driver,
          url: url.toString(),
          uuidExtension: 'pgcrypto',
          installExtensions: false,
          autoLoadEntities: true,
          synchronize: false,
          retryAttempts: 1,
          connectTimeoutMS: 5000,
        };
      },
    }),
    TypeOrmModule.forFeature([Film, Schedule]),
  ],
  providers: [{ provide: FilmsRepository, useClass: AppRepository }],
  exports: [AppConfigModule, FilmsRepository],
})
export class RepositoryModule {}
