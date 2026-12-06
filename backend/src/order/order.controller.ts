import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { OrderDto } from './dto/order.dto';
import { ParseOrderPipe } from './order.pipe';
import { OrderService } from './order.service';

@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  book(@Body(ParseOrderPipe) order: OrderDto) {
    return this.orderService.book(order);
  }
}
