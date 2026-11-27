import type { Service } from '../node-type.js';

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
      // The detection comes with the hook scheduler (#62).
      execute: () =>
        Promise.reject(new Error('timer.every_minutes is not written yet')),
    },
  ],
};
