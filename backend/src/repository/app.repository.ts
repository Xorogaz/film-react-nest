import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { FilmDto } from '../films/dto/films.dto';
import { Film } from '../films/entities/film.entity';
import { Schedule } from '../films/entities/schedule.entity';
import {
  FilmSchedule,
  FilmsRepository,
  SeatReservations,
} from './films.repository';

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

@Injectable()
export class AppRepository implements FilmsRepository {
  constructor(
    @InjectRepository(Film) private readonly films: Repository<Film>,
    @InjectRepository(Schedule)
    private readonly schedules: Repository<Schedule>,
  ) {}

  findFilms(): Promise<FilmDto[]> {
    return this.films.find({ order: { id: 'ASC' } });
  }

  async findSchedules(filmIds: readonly string[]): Promise<FilmSchedule[]> {
    const ids = filmIds.filter((id) => uuid.test(id));
    if (ids.length === 0) return [];

    const films = await this.films.find({
      where: { id: In(ids) },
      relations: { schedule: true },
      order: { schedule: { daytime: 'ASC', id: 'ASC' } },
    });

    return films.map(({ id, schedule }) => ({
      id,
      schedule: schedule.map(
        ({ id, daytime, hall, rows, seats, price, taken }) => ({
          id,
          daytime: daytime.toISOString(),
          hall,
          rows,
          seats,
          price,
          taken,
        }),
      ),
    }));
  }

  async reserveSeats(reservations: SeatReservations): Promise<boolean> {
    const requests = Array.from(reservations, ([filmId, sessions]) =>
      Array.from(sessions, ([id, seats]) => ({ filmId, id, seats })),
    ).flat();
    if (requests.length === 0) return true;

    return this.schedules.manager.transaction(
      'READ COMMITTED',
      async (manager) => {
        const sessions = manager.getRepository(Schedule);
        // Consistent row lock order avoids deadlocks in overlapping orders.
        const locked = await sessions.find({
          where: { id: In(requests.map(({ id }) => id)) },
          order: { id: 'ASC' },
          lock: { mode: 'pessimistic_write' },
        });
        const byId = new Map(locked.map((session) => [session.id, session]));

        for (const { filmId, id, seats } of requests) {
          const session = byId.get(id);
          if (
            !session ||
            session.filmId !== filmId ||
            seats.some((seat) => session.taken.includes(seat))
          ) {
            return false;
          }
          session.taken.push(...seats);
        }

        for (const { id, taken } of locked) {
          await sessions.update(id, { taken });
        }
        return true;
      },
    );
  }
}
