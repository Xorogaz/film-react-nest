export class SeatRequestDto {
  constructor(
    readonly film: string,
    readonly session: string,
    readonly row: number,
    readonly seat: number,
  ) {}
}

export class OrderDto {
  constructor(
    readonly tickets: SeatRequestDto[],
    readonly email?: string,
    readonly phone?: string,
  ) {}
}

export class ConfirmedTicketDto extends SeatRequestDto {
  constructor(
    ticket: SeatRequestDto,
    readonly id: string,
    readonly daytime: string,
    readonly price: number,
  ) {
    super(ticket.film, ticket.session, ticket.row, ticket.seat);
  }
}
