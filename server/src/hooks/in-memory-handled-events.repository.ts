import { Injectable } from '@nestjs/common';
import type { HandledEventsRepository } from './handled-events.repository.js';

@Injectable()
export class InMemoryHandledEventsRepository implements HandledEventsRepository {
  private readonly occurrenceIdsByWorkflowId = new Map<string, Set<string>>();

  recordIfNew(workflowId: string, occurrenceId: string): Promise<boolean> {
    const handledOccurrenceIds =
      this.occurrenceIdsByWorkflowId.get(workflowId) ?? new Set<string>();
    if (handledOccurrenceIds.has(occurrenceId)) {
      return Promise.resolve(false);
    }
    handledOccurrenceIds.add(occurrenceId);
    this.occurrenceIdsByWorkflowId.set(workflowId, handledOccurrenceIds);
    return Promise.resolve(true);
  }
}
