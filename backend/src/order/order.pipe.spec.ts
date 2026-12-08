import { BadRequestException } from '@nestjs/common';
import { ParseOrderPipe } from './order.pipe';

describe('ParseOrderPipe', () => {
  const pipe = new ParseOrderPipe();
  const ticket = {
    film: '0e33c7f6-27a7-4aa0-8e61-65d7e5effecf',
    session: 'f2e429b0-685d-41f8-a8cd-1d8cb63b99ce',
    row: 1,
    seat: 2,
  };

  it('normalizes the film and session UUIDs without changing seat coordinates', () => {
    const order = pipe.transform({
      tickets: [
        {
          ...ticket,
          film: ticket.film.toUpperCase(),
          session: ticket.session.toUpperCase(),
        },
      ],
    });

    expect(order.tickets).toEqual([ticket]);
  });

  it.each([{ row: 0 }, { seat: 1.5 }])(
    'rejects invalid seat coordinates %j',
    (coordinates) => {
      expect(() =>
        pipe.transform({ tickets: [{ ...ticket, ...coordinates }] }),
      ).toThrow(BadRequestException);
    },
  );
});
