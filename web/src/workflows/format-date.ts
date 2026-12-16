const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

const RELATIVE_STEPS: { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] = [
  { unit: 'day', seconds: 86_400 },
  { unit: 'hour', seconds: 3600 },
  { unit: 'minute', seconds: 60 },
];

export function formatDate(isoDate: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
    new Date(isoDate),
  );
}

export function formatDateAndTime(isoDate: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(new Date(isoDate));
}

export function isIsoDate(value: string): boolean {
  return ISO_DATE.test(value);
}

export function formatRelative(isoDate: string, now: number, locale: string): string {
  const secondsAgo = Math.round((now - new Date(isoDate).getTime()) / 1000);
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  for (const step of RELATIVE_STEPS) {
    if (Math.abs(secondsAgo) >= step.seconds) {
      return format.format(-Math.round(secondsAgo / step.seconds), step.unit);
    }
  }
  return format.format(-secondsAgo, 'second');
}

export function formatDuration(milliseconds: number, locale: string): string {
  const [amount, unit] =
    milliseconds < 1000
      ? [milliseconds, 'millisecond']
      : milliseconds < 60_000
        ? [milliseconds / 1000, 'second']
        : [milliseconds / 60_000, 'minute'];
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit,
    unitDisplay: unit === 'minute' ? 'short' : 'narrow',
    maximumFractionDigits: unit === 'second' ? 1 : 0,
  }).format(amount);
}
