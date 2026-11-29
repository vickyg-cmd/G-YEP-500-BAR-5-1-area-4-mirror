import type { Service } from '../node-type.js';
import {
  findDailyOccurrences,
  findEveryMinutesOccurrence,
  isTimeOfDay,
} from './timer-occurrences.js';

const MAX_MINUTES = 24 * 60;

export const timerService: Service = {
  id: 'timer',
  name: 'Timer',
  description: 'Starts a workflow at a given rhythm. No account needed.',
  nodeTypes: [
    {
      id: 'timer.every_minutes',
      kind: 'trigger',
      description: 'Every N minutes',
      parameters: {
        minutes: {
          description: `Minutes between two runs, from 1 to ${MAX_MINUTES}`,
          required: true,
        },
      },
      publishes: ['fired_at', 'weekday'],
      validateParameters: ({ minutes }) => {
        if (minutes === undefined) return [];
        const value = Number(minutes);
        return /^\d+$/.test(minutes) && value >= 1 && value <= MAX_MINUTES
          ? []
          : [
              {
                parameter: 'minutes',
                message: `must be a whole number from 1 to ${MAX_MINUTES}`,
              },
            ];
      },
      execute: ({ minutes }, { now }) =>
        Promise.resolve([findEveryMinutesOccurrence(Number(minutes), now)]),
    },
    {
      id: 'timer.daily_at',
      kind: 'trigger',
      description: 'Every day at a given time',
      parameters: {
        time: {
          description: 'Time of day in UTC, written HH:MM, such as 08:30',
          required: true,
        },
      },
      publishes: ['fired_at', 'weekday'],
      validateParameters: ({ time }) =>
        time === undefined || isTimeOfDay(time)
          ? []
          : [
              {
                parameter: 'time',
                message: 'must be written HH:MM, from 00:00 to 23:59',
              },
            ],
      execute: ({ time }, { now }) =>
        Promise.resolve(findDailyOccurrences(time, now)),
    },
  ],
};
