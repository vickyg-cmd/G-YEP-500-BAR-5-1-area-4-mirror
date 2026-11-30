import { Check } from 'lucide-react';
import { useTexts } from '../translations/use-texts.ts';
import { WIZARD_STEPS, type WizardStep } from './wizard-steps.ts';

type StepState = 'error' | 'current' | 'done' | 'upcoming';

interface WizardProgressProps {
  currentStep: WizardStep;
  stepsWithErrors: Set<WizardStep>;
  onSelect: (step: WizardStep) => void;
}

export function WizardProgress({
  currentStep,
  stepsWithErrors,
  onSelect,
}: WizardProgressProps) {
  const texts = useTexts();
  const currentIndex = WIZARD_STEPS.indexOf(currentStep);
  return (
    <nav aria-label={texts.builderPage.progress} className="wizard-progress">
      <ol>
        {WIZARD_STEPS.map((step, index) => {
          const state = findStepState(index, currentIndex, stepsWithErrors.has(step));
          return (
            <li key={step} className={`wizard-progress__item is-${state}`}>
              <button
                type="button"
                className="wizard-progress__button"
                aria-current={index === currentIndex ? 'step' : undefined}
                onClick={() => onSelect(step)}
              >
                <span className="wizard-progress__number" aria-hidden="true">
                  {state === 'done' ? <Check size={14} strokeWidth={2.5} /> : index + 1}
                </span>
                <span className="wizard-progress__label">
                  {texts.builderPage.stepLabels[step]}
                </span>
                {state === 'error' && (
                  <span className="visually-hidden">{texts.builderPage.stepHasError}</span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function findStepState(index: number, currentIndex: number, hasError: boolean): StepState {
  if (hasError) {
    return 'error';
  }
  if (index === currentIndex) {
    return 'current';
  }
  return index < currentIndex ? 'done' : 'upcoming';
}
