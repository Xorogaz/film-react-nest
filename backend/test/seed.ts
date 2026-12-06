import { NestFactory } from '@nestjs/core';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AppModule } from '../src/app.module';
import { FilmRecord } from '../src/repository/film.schema';
import { FilmsRepository } from '../src/repository/films.repository';

export async function readSeedFilms(): Promise<FilmRecord[]> {
  const contents = await readFile(
    join(__dirname, 'mongodb_initial_stub.json'),
    'utf8',
  );
  return JSON.parse(contents) as FilmRecord[];
}

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error'],
    abortOnError: false,
  });
  try {
    const repository = app.get(FilmsRepository);
    const count = await repository.seedFilms(await readSeedFilms());
    console.log(`Добавлено фильмов: ${count}`);
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  seed().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
