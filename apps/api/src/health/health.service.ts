import { Inject, Injectable, Optional } from '@nestjs/common';
import { DATABASE_REGISTERED } from '../database/database.module';

export interface HealthStatus {
  status: 'ok';
  service: 'trackback-api';
  database: {
    enabled: boolean;
  };
  timestamp: string;
}

@Injectable()
export class HealthService {
  constructor(
    @Optional()
    @Inject(DATABASE_REGISTERED)
    private readonly databaseRegistered = false,
  ) {}

  getStatus(): HealthStatus {
    return {
      status: 'ok',
      service: 'trackback-api',
      database: {
        enabled: Boolean(this.databaseRegistered),
      },
      timestamp: new Date().toISOString(),
    };
  }
}
