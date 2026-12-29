import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ListDto } from '../common/list.dto';
import { FilmsController } from './films.controller';
import { FilmsService } from './films.service';

describe('FilmsController', () => {
  const service = { getFilms: jest.fn(), getSchedule: jest.fn() };
  let moduleRef: TestingModule;
  let controller: FilmsController;

  beforeEach(async () => {
    jest.resetAllMocks();
    moduleRef = await Test.createTestingModule({
      controllers: [FilmsController],
      providers: [{ provide: FilmsService, useValue: service }],
    }).compile();
    controller = moduleRef.get(FilmsController);
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it('returns the catalog from the service', async () => {
    const catalog = new ListDto([]);
    service.getFilms.mockResolvedValue(catalog);

    await expect(controller.getFilms()).resolves.toBe(catalog);
    expect(service.getFilms).toHaveBeenCalledTimes(1);
  });

  it('passes the requested film ID to the service', async () => {
    const schedule = new ListDto([]);
    service.getSchedule.mockResolvedValue(schedule);

    await expect(controller.getSchedule('film-id')).resolves.toBe(schedule);
    expect(service.getSchedule).toHaveBeenCalledWith('film-id');
  });

  it('propagates the error for a missing film', async () => {
    const error = new NotFoundException();
    service.getSchedule.mockRejectedValue(error);

    await expect(controller.getSchedule('missing-film')).rejects.toBe(error);
  });
});
