import { NestFactory } from '@nestjs/core';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';

export async function seedDatabase(dataSource: DataSource, schema?: string) {
  const files = ['prac.init.sql', 'prac.films.sql', 'prac.shedules.sql'];
  const statements = await Promise.all(
    files.map((file) => readFile(join(__dirname, file), 'utf8')),
  );

  await dataSource.transaction(async (manager) => {
    if (schema) {
      await manager.query("SELECT set_config('search_path', $1, true)", [
        schema,
      ]);
    }
    for (const statement of statements) {
      await manager.query(statement);
    }
  });
}

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error'],
    abortOnError: false,
  });
  try {
    await seedDatabase(app.get(DataSource));
    console.log('Таблицы и начальные данные готовы.');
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
