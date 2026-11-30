import type { TriggerType } from '../../src/nodes/node-type.js';
import { timerService } from '../../src/nodes/services/timer.js';

const USER_ID = 'user-1';

function findTimerAction(id: string): TriggerType {
  const nodeType = timerService.nodeTypes.find((type) => type.id === id);
  if (nodeType?.kind !== 'trigger') {
    throw new Error(`${id} is not a Timer Action`);
  }
  return nodeType;
}

function findEvents(
  id: string,
  parameters: Record<string, string>,
  now: string,
) {
  return findTimerAction(id).execute(parameters, {
    userId: USER_ID,
    now: new Date(now),
  });
}

describe('timer.every_minutes', () => {
  const everyFiveMinutes = { minutes: '5' };

  it('gives the start of the current period, with its weekday', async () => {
    const events = await findEvents(
      'timer.every_minutes',
      everyFiveMinutes,
      '2026-11-30T09:07:30.000Z',
    );

    expect(events).toEqual([
      {
        id: '2026-11-30T09:05:00.000Z',
        values: { fired_at: '2026-11-30T09:05:00.000Z', weekday: 'Monday' },
      },
    ]);
  });

  it('gives the same event during the whole period', async () => {
    const early = await findEvents(
      'timer.every_minutes',
      everyFiveMinutes,
      '2026-11-30T09:05:00.000Z',
    );
    const late = await findEvents(
      'timer.every_minutes',
      everyFiveMinutes,
      '2026-11-30T09:09:59.999Z',
    );

    expect(late[0]!.id).toBe(early[0]!.id);
  });

  it('gives a new event in the next period', async () => {
    const current = await findEvents(
      'timer.every_minutes',
      everyFiveMinutes,
      '2026-11-30T09:09:59.999Z',
    );
    const next = await findEvents(
      'timer.every_minutes',
      everyFiveMinutes,
      '2026-11-30T09:10:00.000Z',
    );

    expect(next[0]!.id).not.toBe(current[0]!.id);
  });
});

describe('timer.daily_at', () => {
  const atNine = { time: '09:00' };

  it('fires during the hour after the time, with the time of the day as id', async () => {
    const events = await findEvents(
      'timer.daily_at',
      atNine,
      '2026-11-30T09:20:00.000Z',
    );

    expect(events).toEqual([
      {
        id: '2026-11-30T09:00:00.000Z',
        values: { fired_at: '2026-11-30T09:00:00.000Z', weekday: 'Monday' },
      },
    ]);
  });

  it.each([
    ['before the time', '2026-11-30T08:59:59.999Z'],
    ['an hour after the time', '2026-11-30T10:00:00.000Z'],
  ])('does not fire %s', async (_case, now) => {
    const events = await findEvents('timer.daily_at', atNine, now);

    expect(events).toEqual([]);
  });

  it('gives a new event the next day', async () => {
    const monday = await findEvents(
      'timer.daily_at',
      atNine,
      '2026-11-30T09:00:00.000Z',
    );
    const tuesday = await findEvents(
      'timer.daily_at',
      atNine,
      '2026-12-01T09:00:00.000Z',
    );

    expect(tuesday[0]!.id).not.toBe(monday[0]!.id);
    expect(tuesday[0]!.values.weekday).toBe('Tuesday');
  });

  it.each(['09:00', '00:00', '23:59'])('accepts the time %s', (time) => {
    expect(
      findTimerAction('timer.daily_at').validateParameters({ time }),
    ).toEqual([]);
  });

  it.each(['9:00', '24:00', '12:60', 'noon'])('refuses the time %s', (time) => {
    expect(
      findTimerAction('timer.daily_at').validateParameters({ time }),
    ).toEqual([
      {
        parameter: 'time',
        message: 'must be written HH:MM, from 00:00 to 23:59',
      },
    ]);
  });
});
