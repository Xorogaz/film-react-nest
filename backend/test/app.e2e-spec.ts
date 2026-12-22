import { INestApplication } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { API_PREFIX, APP_CONFIG, AppConfig } from '../src/app.config.provider';
import { AppModule } from '../src/app.module';
import { ListDto } from '../src/common/list.dto';
import { SessionDto } from '../src/films/dto/films.dto';
import { Film } from '../src/films/entities/film.entity';
import { Schedule } from '../src/films/entities/schedule.entity';
import { SeatRequestDto } from '../src/order/dto/order.dto';
import { FilmsRepository } from '../src/repository/films.repository';
import { seedDatabase } from './seed';

describe('Film API (e2e)', () => {
  const api = `/${API_PREFIX}`;
  const schema = `film_e2e_${randomUUID().replace(/-/g, '')}`;
  let app: INestApplication;
  let dataSource: DataSource;
  let schemaCreated = false;
  let repository: FilmsRepository;
  let firstTicket: SeatRequestDto;
  let secondSession: string;
  let anotherFilmTicket: SeatRequestDto;
  let poster: string;

  beforeAll(async () => {
    const databaseUrl = process.env.TEST_DATABASE_URL;
    if (!databaseUrl)
      throw new Error('Set TEST_DATABASE_URL for the e2e database');

    dataSource = new DataSource({
      type: 'postgres',
      url: databaseUrl,
      schema,
      entities: [Film, Schedule],
      connectTimeoutMS: 5000,
    });
    await dataSource.initialize();
    await dataSource.query(`CREATE SCHEMA "${schema}"`);
    schemaCreated = true;
    await seedDatabase(dataSource, schema);

    const config: AppConfig = {
      database: {
        driver: 'postgres',
        url: databaseUrl,
        username: '',
        password: '',
      },
      port: 3000,
    };

    const adapter = new ExpressAdapter();
    const adapterHost = new HttpAdapterHost<ExpressAdapter>();
    adapterHost.httpAdapter = adapter;

    const testingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(HttpAdapterHost)
      .useValue(adapterHost)
      .overrideProvider(APP_CONFIG)
      .useValue(config)
      .overrideProvider(getDataSourceToken())
      .useValue(dataSource)
      .compile();
    app = testingModule.createNestApplication(adapter);
    app.setGlobalPrefix(API_PREFIX);
    await app.init();

    repository = app.get(FilmsRepository);
    const films = await repository.findFilms();
    const [film, anotherFilm] = await repository.findSchedules(
      films.slice(0, 2).map(({ id }) => id),
    );
    firstTicket = {
      film: film.id,
      session: film.schedule[0].id,
      row: 1,
      seat: 1,
    };
    secondSession = film.schedule[1].id;
    anotherFilmTicket = {
      ...firstTicket,
      film: anotherFilm.id,
      session: anotherFilm.schedule[0].id,
    };
    poster = films.find(({ id }) => id === film.id)!.image;
  }, 15000);

  afterAll(async () => {
    try {
      if (schemaCreated)
        await dataSource.query(`DROP SCHEMA "${schema}" CASCADE`);
    } finally {
      if (app) await app.close();
      else if (dataSource?.isInitialized) await dataSource.destroy();
    }
  });

  function getSchedule(film: string) {
    return request(app.getHttpServer()).get(`${api}/films/${film}/schedule`);
  }

  async function getTaken({ film, session }: SeatRequestDto) {
    const response = await getSchedule(film).expect(200);
    const body: ListDto<SessionDto> = response.body;
    return body.items.find(({ id }) => id === session)?.taken;
  }

  function order(tickets: SeatRequestDto[]) {
    return request(app.getHttpServer()).post(`${api}/order`).send({
      email: 'api-check@example.com',
      phone: '+7 (999) 999-99-99',
      tickets,
    });
  }

  it('serves films, schedules and the poster', async () => {
    const response = await request(app.getHttpServer())
      .get(`${api}/films/`)
      .expect(200);
    expect(response.body.items).toContainEqual(
      expect.objectContaining({ id: firstTicket.film, image: poster }),
    );
    expect(response.body.total).toBe(response.body.items.length);

    const schedule = await getSchedule(firstTicket.film).expect(200);
    expect(schedule.body.items).toContainEqual(
      expect.objectContaining({
        id: firstTicket.session,
        hall: expect.any(Number),
        taken: expect.any(Array),
      }),
    );
    expect(schedule.body.total).toBe(schedule.body.items.length);

    await request(app.getHttpServer())
      .get(`/content/afisha${poster}`)
      .expect('Content-Type', /image\/jpeg/)
      .expect(200);
    await getSchedule(randomUUID()).expect(404);
    await getSchedule('invalid-id').expect(404);
  });

  it('confirms tickets for multiple films and sessions and saves each seat', async () => {
    const secondTicket = { ...firstTicket, session: secondSession };
    const tickets = [firstTicket, secondTicket, anotherFilmTicket];
    const response = await order(tickets).expect(200);

    expect(response.body).toEqual({
      total: 3,
      items: tickets.map((ticket) => ({
        ...ticket,
        id: expect.any(String),
        price: expect.any(Number),
        daytime: expect.any(String),
      })),
    });
    for (const ticket of tickets) {
      expect(await getTaken(ticket)).toContain('1:1');
    }
  });

  it('rejects invalid coordinates and duplicate seats without saving a partial order', async () => {
    const ticket = { ...firstTicket, seat: 2 };
    await order([ticket, { ...ticket, seat: 100 }]).expect(400);
    await order([ticket, ticket]).expect(400);
    await order([{ ...ticket, session: randomUUID() }]).expect(400);
    await order([{ ...ticket, film: 'invalid-id' }]).expect(400);
    await order([{ ...ticket, row: 0 }]).expect(400);
    await order([]).expect(400);
    expect(await getTaken(ticket)).not.toContain('1:2');
  });

  it('rejects a repeated reservation', async () => {
    const ticket = { ...firstTicket, seat: 3 };
    await order([ticket]).expect(200);
    await order([ticket]).expect(400);
    expect(await getTaken(ticket)).toContain('1:3');
  });

  it('accepts the same UUIDs in uppercase and lowercase', async () => {
    const ticket = { ...firstTicket, seat: 6 };
    const upperCaseTicket = {
      ...ticket,
      film: ticket.film.toUpperCase(),
      session: ticket.session.toUpperCase(),
    };

    await getSchedule(upperCaseTicket.film).expect(200);
    const response = await order([upperCaseTicket]).expect(200);
    expect(response.body.items[0]).toMatchObject(ticket);
    await order([ticket]).expect(400);
  });

  it('allows only one of two concurrent requests for the same seat', async () => {
    const ticket = { ...firstTicket, seat: 4 };
    const results = await Promise.all([order([ticket]), order([ticket])]);
    expect(results.map(({ status }) => status).sort()).toEqual([200, 400]);
    expect((await getTaken(ticket))?.filter((seat) => seat === '1:4')).toEqual([
      '1:4',
    ]);
  });

  it('does not save any seats from a multi-film order with a conflict', async () => {
    const first = { ...firstTicket, seat: 5 };
    const second = { ...anotherFilmTicket, seat: 5 };
    await order([second]).expect(200);

    const saved = await repository.reserveSeats(
      new Map([
        [first.film, new Map([[first.session, ['1:5']]])],
        [second.film, new Map([[second.session, ['1:5']]])],
      ]),
    );

    expect(saved).toBe(false);
    expect(await getTaken(first)).not.toContain('1:5');
    expect(await getTaken(second)).toContain('1:5');
  });
});
