import { Injectable, NotFoundException } from '@nestjs/common';
import { errorResponse } from '../common/error-response';
import { ListDto } from '../common/list.dto';
import { FilmsRepository } from '../repository/films.repository';
import { FilmDto, SessionDto } from './dto/films.dto';

@Injectable()
export class FilmsService {
  constructor(private readonly filmsRepository: FilmsRepository) {}

  async getFilms(): Promise<ListDto<FilmDto>> {
    const films = await this.filmsRepository.findFilms();
    return new ListDto(
      films.map(
        (film) =>
          new FilmDto(
            film.id,
            film.rating,
            film.director,
            film.tags,
            film.title,
            film.about,
            film.description,
            film.image,
            film.cover,
          ),
      ),
    );
  }

  async getSchedule(id: string): Promise<ListDto<SessionDto>> {
    const [film] = await this.filmsRepository.findSchedules([id]);
    if (!film) {
      throw new NotFoundException(errorResponse('Фильм не найден.'));
    }

    return new ListDto(
      (film.schedule ?? []).map(
        (session) =>
          new SessionDto(
            session.id,
            session.daytime,
            session.hall,
            session.rows,
            session.seats,
            session.price,
            session.taken ?? [],
          ),
      ),
    );
  }
}
