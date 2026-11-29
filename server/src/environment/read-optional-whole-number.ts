export function readOptionalWholeNumber(
  name: string,
  defaultValue: number,
): number {
  const value = process.env[name];
  if (value === undefined || value === '') {
    return defaultValue;
  }
  if (!/^\d+$/.test(value) || Number(value) < 1) {
    throw new Error(
      `${name} environment variable must be a whole number from 1`,
    );
  }
  return Number(value);
}
