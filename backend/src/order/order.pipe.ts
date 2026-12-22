import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { errorResponse } from '../common/error-response';
import { OrderDto, SeatRequestDto } from './dto/order.dto';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isSeatCoordinate(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function orderError(message: string): BadRequestException {
  return new BadRequestException(errorResponse(message));
}

@Injectable()
export class ParseOrderPipe implements PipeTransform<unknown, OrderDto> {
  transform(value: unknown): OrderDto {
    if (!isObject(value)) {
      throw orderError('Передайте данные заказа в виде объекта.');
    }

    const { email, phone, tickets } = value;
    if (
      (email !== undefined && !isText(email)) ||
      (phone !== undefined && !isText(phone))
    ) {
      throw orderError('Укажите контакты в виде непустых строк.');
    }

    if (!Array.isArray(tickets) || tickets.length === 0) {
      throw orderError('Добавьте в заказ хотя бы один билет.');
    }

    return new OrderDto(tickets.map(this.parseTicket), email, phone);
  }

  private parseTicket(value: unknown): SeatRequestDto {
    if (!isObject(value)) {
      throw orderError('Передайте каждый билет в виде объекта.');
    }
    const { film, session, row, seat } = value;
    if (
      !isText(film) ||
      !isText(session) ||
      !isSeatCoordinate(row) ||
      !isSeatCoordinate(seat)
    ) {
      throw orderError('Для билета укажите фильм, сеанс, ряд и место.');
    }
    return new SeatRequestDto(
      film.toLowerCase(),
      session.toLowerCase(),
      row,
      seat,
    );
  }
}
