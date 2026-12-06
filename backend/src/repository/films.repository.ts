import { Inject, Injectable, OnApplicationShutdown } from '@nestjs/common';
import { Connection, Model } from 'mongoose';
import { FilmRecord, FilmSchedule, filmSchema } from './film.schema';

export const MONGO_CONNECTION = Symbol('MONGO_CONNECTION');

type SessionReservations = ReadonlyMap<string, string[]>;
type FilmReservation = [film: string, sessions: SessionReservations];

@Injectable()
export class FilmsRepository implements OnApplicationShutdown {
  private readonly films: Model<FilmRecord>;

  constructor(
    @Inject(MONGO_CONNECTION) private readonly connection: Connection,
  ) {
    this.films = connection.model('Film', filmSchema);
  }

  async onApplicationShutdown() {
    await this.connection.close();
  }

  async findFilms(): Promise<Omit<FilmRecord, 'schedule'>[]> {
    return this.films.find({}, { schedule: 0 }).lean().exec();
  }

  async findSchedules(filmIds: readonly string[]): Promise<FilmSchedule[]> {
    return this.films
      .find({ id: { $in: filmIds } }, { id: 1, schedule: 1 })
      .lean()
      .exec();
  }

  async reserveSeats(
    reservations: ReadonlyMap<string, SessionReservations>,
  ): Promise<boolean> {
    const saved: FilmReservation[] = [];
    try {
      for (const [film, sessions] of reservations) {
        // The filter and update are evaluated together for the entire film.
        const conditions = Array.from(sessions, ([id, seats]) => ({
          schedule: { $elemMatch: { id, taken: { $nin: seats } } },
        }));
        const { arrayFilters, paths } = this.seatPaths(sessions);
        const result = await this.films
          .updateOne(
            { id: film, $and: conditions },
            {
              $addToSet: Object.fromEntries(
                paths.map(([path, seats]) => [path, { $each: seats }]),
              ),
            },
            { arrayFilters },
          )
          .exec();

        if (result.matchedCount === 0) break;
        saved.push([film, sessions]);
      }
    } catch (error) {
      await this.releaseSeats(saved);
      throw error;
    }

    if (saved.length === reservations.size) return true;
    await this.releaseSeats(saved);
    return false;
  }

  async seedFilms(films: FilmRecord[]): Promise<number> {
    await this.films.init();
    const result = await this.films.bulkWrite(
      films.map((film) => ({
        updateOne: {
          filter: { id: film.id },
          update: { $setOnInsert: film },
          upsert: true,
        },
      })),
    );
    return result.upsertedCount;
  }

  private seatPaths(sessions: SessionReservations) {
    const entries = Array.from(sessions);
    return {
      arrayFilters: entries.map(([id], index) => ({ [`s${index}.id`]: id })),
      paths: entries.map(
        ([, seats], index) => [`schedule.$[s${index}].taken`, seats] as const,
      ),
    };
  }

  private async releaseSeats(saved: FilmReservation[]) {
    await Promise.all(
      saved.map(([id, sessions]) => {
        const { arrayFilters, paths } = this.seatPaths(sessions);
        return this.films
          .updateOne(
            { id },
            {
              $pull: Object.fromEntries(
                paths.map(([path, seats]) => [path, { $in: seats }]),
              ),
            },
            { arrayFilters },
          )
          .exec();
      }),
    );
  }
}
