import type { FieldError } from '../api/api-error.ts';

export type WizardStep = 'trigger' | 'steps' | 'condition' | 'review';

export const WIZARD_STEPS: readonly WizardStep[] = [
  'trigger',
  'steps',
  'condition',
  'review',
];

const STEP_OF_PATH_START: readonly [string, WizardStep][] = [
  ['name', 'trigger'],
  ['definition.trigger', 'trigger'],
  ['definition.steps', 'steps'],
  ['definition.condition', 'condition'],
];

export function findStepOfError(path: string): WizardStep {
  const match = STEP_OF_PATH_START.find(([pathStart]) => path.startsWith(pathStart));
  return match ? match[1] : 'review';
}

export function listStepsWithErrors(fieldErrors: FieldError[]): Set<WizardStep> {
  return new Set(fieldErrors.map((fieldError) => findStepOfError(fieldError.path)));
}

export function findFirstStepWithError(fieldErrors: FieldError[]): WizardStep {
  const stepsWithErrors = listStepsWithErrors(fieldErrors);
  return WIZARD_STEPS.find((step) => stepsWithErrors.has(step)) ?? 'review';
}
