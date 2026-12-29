import { LoggerService, LogLevel } from '@nestjs/common';
import { inspect } from 'node:util';

export abstract class StructuredLogger implements LoggerService {
  abstract formatMessage(
    level: LogLevel,
    message: unknown,
    ...params: unknown[]
  ): string;

  log(message: unknown, ...params: unknown[]) {
    console.log(this.formatMessage('log', message, ...params));
  }

  warn(message: unknown, ...params: unknown[]) {
    console.warn(this.formatMessage('warn', message, ...params));
  }

  error(message: unknown, ...params: unknown[]) {
    console.error(this.formatMessage('error', message, ...params));
  }

  debug(message: unknown, ...params: unknown[]) {
    console.debug(this.formatMessage('debug', message, ...params));
  }

  verbose(message: unknown, ...params: unknown[]) {
    console.log(this.formatMessage('verbose', message, ...params));
  }

  fatal(message: unknown, ...params: unknown[]) {
    console.error(this.formatMessage('fatal', message, ...params));
  }

  protected serialize(value: unknown): string {
    return (
      JSON.stringify(value, (_key: string, entry: unknown) => {
        if (entry instanceof Error) {
          return {
            name: entry.name,
            message: entry.message,
            stack: entry.stack,
          };
        }
        return typeof entry === 'bigint' ? entry.toString() : entry;
      }) ?? 'null'
    );
  }

  protected formatValue(value: unknown): string {
    if (typeof value === 'string') return value;

    try {
      return this.serialize(value);
    } catch {
      return inspect(value, { customInspect: false });
    }
  }
}
