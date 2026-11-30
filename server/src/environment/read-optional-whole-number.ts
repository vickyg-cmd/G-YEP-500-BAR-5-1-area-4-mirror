export function readOptionalWholeNumber(
  name: string,
  defaultValue: number,
  maximum: number,
): number {
  const value = process.env[name];
  if (value === undefined || value === '') {
    return defaultValue;
  }
  const number = Number(value);
  if (!/^\d+$/.test(value) || number < 1 || number > maximum) {
    throw new Error(
      `${name} environment variable must be a whole number from 1 to ${maximum}`,
    );
  }
  return number;
}
