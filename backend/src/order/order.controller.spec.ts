import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ListDto } from '../common/list.dto';
import { ConfirmedTicketDto, OrderDto, SeatRequestDto } from './dto/order.dto';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';

describe('OrderController', () => {
  const service = { book: jest.fn() };
  const seat = new SeatRequestDto('film-id', 'session-id', 1, 2);
  const order = new OrderDto([seat], 'viewer@example.com');
  let moduleRef: TestingModule;
  let controller: OrderController;

  beforeEach(async () => {
    jest.resetAllMocks();
    moduleRef = await Test.createTestingModule({
      controllers: [OrderController],
      providers: [{ provide: OrderService, useValue: service }],
    }).compile();
    controller = moduleRef.get(OrderController);
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it('passes the order to the service and returns the confirmed tickets', async () => {
    const result = new ListDto([
      new ConfirmedTicketDto(seat, 'ticket-id', '2030-01-01T10:00:00Z', 350),
    ]);
    service.book.mockResolvedValue(result);

    await expect(controller.book(order)).resolves.toBe(result);
    expect(service.book).toHaveBeenCalledWith(order);
  });

  it('propagates a booking conflict from the service', async () => {
    const error = new BadRequestException();
    service.book.mockRejectedValue(error);

    await expect(controller.book(order)).rejects.toBe(error);
  });
});
