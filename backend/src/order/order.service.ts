import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { errorResponse } from '../common/error-response';
import { ListDto } from '../common/list.dto';
import { FilmsRepository } from '../repository/films.repository';
import { ConfirmedTicketDto, OrderDto } from './dto/order.dto';

@Injectable()
export class OrderService {
  constructor(private readonly filmsRepository: FilmsRepository) {}

  async book(order: OrderDto): Promise<ListDto<ConfirmedTicketDto>> {
    const filmIds = [...new Set(order.tickets.map(({ film }) => film))];
    const schedules = await this.filmsRepository.findSchedules(filmIds);
    const films = new Map(
      schedules.map(({ id, schedule }) => [
        id,
        new Map((schedule ?? []).map((session) => [session.id, session])),
      ]),
    );
    const reservations = new Map<string, Map<string, string[]>>();

    const tickets = order.tickets.map((ticket) => {
      const film = films.get(ticket.film);
      if (!film) {
        throw new BadRequestException(errorResponse('Фильм не найден.'));
      }
      const session = film.get(ticket.session);
      if (!session) {
        throw new BadRequestException(errorResponse('Сеанс не найден.'));
      }
      if (ticket.row > session.rows || ticket.seat > session.seats) {
        throw new BadRequestException(
          errorResponse('Такого места в зале нет.'),
        );
      }

      const seat = `${ticket.row}:${ticket.seat}`;
      const sessions =
        reservations.get(ticket.film) ?? new Map<string, string[]>();
      const seats = sessions.get(ticket.session) ?? [];
      if (seats.includes(seat)) {
        throw new BadRequestException(
          errorResponse('Место повторяется в заказе.'),
        );
      }
      if (session.taken?.includes(seat)) {
        throw new BadRequestException(
          errorResponse('Это место уже забронировано.'),
        );
      }
      seats.push(seat);
      sessions.set(ticket.session, seats);
      reservations.set(ticket.film, sessions);

      return new ConfirmedTicketDto(
        ticket,
        randomUUID(),
        session.daytime,
        session.price,
      );
    });

    if (!(await this.filmsRepository.reserveSeats(reservations))) {
      throw new BadRequestException(
        errorResponse('Это место уже забронировано.'),
      );
    }

    return new ListDto(tickets);
  }
}
