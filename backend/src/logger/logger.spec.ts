import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { DevLogger } from './dev.logger';
import { JsonLogger } from './json.logger';
import { APP_LOGGER, LoggerModule } from './logger.module';
import { TskvLogger } from './tskv.logger';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('LoggerModule', () => {
  it.each([
    { format: undefined, logger: DevLogger },
    { format: 'dev', logger: DevLogger },
    { format: 'json', logger: JsonLogger },
    { format: 'tskv', logger: TskvLogger },
  ])(
    'selects $logger.name for LOG_FORMAT=$format',
    async ({ format, logger }) => {
      const moduleRef = await Test.createTestingModule({
        imports: [
          ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
          LoggerModule,
        ],
      })
        .overrideProvider(ConfigService)
        .useValue({
          get: (_key: string, fallback: string) => format ?? fallback,
        })
        .compile();

      try {
        expect(moduleRef.get(APP_LOGGER)).toBeInstanceOf(logger);
      } finally {
        await moduleRef.close();
      }
    },
  );
});

describe('JsonLogger', () => {
  const logger = new JsonLogger();

  it('preserves the message and all optional parameters in one JSON record', () => {
    const write = jest
      .spyOn(console, 'log')
      .mockImplementation(() => undefined);
    logger.log({ total: 6 }, 'FilmsService', 200);

    expect(write).toHaveBeenCalledTimes(1);
    expect(JSON.parse(write.mock.calls[0][0])).toEqual({
      level: 'log',
      message: { total: 6 },
      optionalParams: ['FilmsService', 200],
    });
  });

  it('includes the error and stack in the JSON record', () => {
    const error = new Error('test error');
    const output = logger.formatMessage('error', error);

    expect(JSON.parse(output)).toMatchObject({
      level: 'error',
      message: { name: 'Error', message: 'test error', stack: error.stack },
    });
  });

  it('produces a JSON record when an object contains a circular reference', () => {
    const message = { self: {} };
    message.self = message;

    expect(JSON.parse(logger.formatMessage('warn', message))).toMatchObject({
      level: 'warn',
      message: expect.stringContaining('[Circular'),
      optionalParams: [],
    });
  });
});

describe('TskvLogger', () => {
  const logger = new TskvLogger();

  it('uses tabs between flat fields and escapes special characters in values', () => {
    const message = 'one\ttwo\nthree\r\0\\=end';

    expect(logger.formatMessage('warn', message, 'Nest')).toBe(
      'level=warn\tmessage=one\\ttwo\\nthree\\r\\0\\\\=end\toptionalParams=["Nest"]',
    );
  });
});

describe.each([
  { name: 'JSON', logger: new JsonLogger() },
  { name: 'TSKV', logger: new TskvLogger() },
])('$name console logging', ({ logger }) => {
  it.each([
    ['log', 'log'],
    ['warn', 'warn'],
    ['error', 'error'],
    ['debug', 'debug'],
    ['verbose', 'log'],
    ['fatal', 'error'],
  ] as const)('writes %s using console.%s', (level, method) => {
    const write = jest
      .spyOn(console, method)
      .mockImplementation(() => undefined);

    logger[level]('message', 'context');

    expect(write).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(
      logger.formatMessage(level, 'message', 'context'),
    );
  });
});
