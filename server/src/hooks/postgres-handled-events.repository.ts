import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { HandledEventsRepository } from './handled-events.repository.js';

// Kept in the database, so a restart does not handle every event again.
@Injectable()
export class PostgresHandledEventsRepository implements HandledEventsRepository {
  constructor(private readonly database: DataSource) {}

  async recordIfNew(
    workflowId: string,
    occurrenceId: string,
  ): Promise<boolean> {
    // The primary key decides, so two checks at once cannot both be first.
    const rows: unknown[] = await this.database.query(
      `INSERT INTO handled_events (workflow_id, occurrence_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING RETURNING 1`,
      [workflowId, occurrenceId],
    );
    return rows.length > 0;
  }
}
