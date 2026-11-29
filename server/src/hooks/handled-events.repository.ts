export interface HandledEventsRepository {
  recordIfNew(workflowId: string, occurrenceId: string): Promise<boolean>;
}

export const HANDLED_EVENTS_REPOSITORY = Symbol('HandledEventsRepository');
