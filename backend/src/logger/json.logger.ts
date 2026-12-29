import { Injectable, LogLevel } from '@nestjs/common';
import { StructuredLogger } from './structured.logger';

@Injectable()
export class JsonLogger extends StructuredLogger {
  formatMessage(
    level: LogLevel,
    message: unknown,
    ...optionalParams: unknown[]
  ): string {
    try {
      return this.serialize({
        level,
        message: message ?? null,
        optionalParams,
      });
    } catch {
      return this.serialize({
        level,
        message: this.formatValue(message),
        optionalParams: optionalParams.map((param) => this.formatValue(param)),
      });
    }
  }
}
