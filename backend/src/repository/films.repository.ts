import { FilmDto, SessionDto } from '../films/dto/films.dto';

export type FilmSchedule = Pick<FilmDto, 'id'> & { schedule: SessionDto[] };
export type SeatReservations = ReadonlyMap<
  string,
  ReadonlyMap<string, string[]>
>;

export interface FilmsRepository {
  findFilms(): Promise<FilmDto[]>;
  findSchedules(filmIds: readonly string[]): Promise<FilmSchedule[]>;
  reserveSeats(reservations: SeatReservations): Promise<boolean>;
}

// Nest uses this value as the constructor injection token for the interface.
export const FilmsRepository = class FilmsRepository {};
