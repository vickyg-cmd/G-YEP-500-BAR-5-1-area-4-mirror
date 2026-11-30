import type { Occurrence } from '../node-type.js';

const MILLISECONDS_PER_MINUTE = 60_000;
const TIME_OF_DAY = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const DAILY_START_WINDOW_IN_MINUTES = 60;

export function isTimeOfDay(text: string): boolean {
  return TIME_OF_DAY.test(text);
}

export function findEveryMinutesOccurrence(
  minutes: number,
  now: Date,
): Occurrence {
  const periodInMilliseconds = minutes * MILLISECONDS_PER_MINUTE;
  const periodIndex = Math.floor(now.getTime() / periodInMilliseconds);
  return describeFiring(new Date(periodIndex * periodInMilliseconds));
}

export function findDailyOccurrences(
  timeOfDay: string,
  now: Date,
): Occurrence[] {
  const [hours, minutes] = timeOfDay.split(':').map(Number);
  const todayAtTime = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      hours,
      minutes,
    ),
  );
  const minutesSinceTime =
    (now.getTime() - todayAtTime.getTime()) / MILLISECONDS_PER_MINUTE;
  const isInStartWindow =
    minutesSinceTime >= 0 && minutesSinceTime < DAILY_START_WINDOW_IN_MINUTES;
  return isInStartWindow ? [describeFiring(todayAtTime)] : [];
}

function describeFiring(firedAt: Date): Occurrence {
  const firedAtText = firedAt.toISOString();
  const weekday = firedAt.toLocaleDateString('en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  });
  return {
    id: firedAtText,
    values: { fired_at: firedAtText, weekday },
  };
}
