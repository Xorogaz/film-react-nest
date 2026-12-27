import { Injectable, LogLevel } from '@nestjs/common';
import { StructuredLogger } from './structured.logger';

@Injectable()
export class TskvLogger extends StructuredLogger {
  formatMessage(
    level: LogLevel,
    message: unknown,
    ...optionalParams: unknown[]
  ): string {
    return [
      `level=${level}`,
      `message=${this.formatField(message)}`,
      `optionalParams=${this.formatField(optionalParams)}`,
    ].join('\t');
  }

  private formatField(value: unknown): string {
    return this.formatValue(value)
      .replaceAll('\\', '\\\\')
      .replaceAll('\t', '\\t')
      .replaceAll('\n', '\\n')
      .replaceAll('\r', '\\r')
      .replaceAll('\0', '\\0');
  }
}
