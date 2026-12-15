import { ArrowLeft, ArrowRight, Check, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { ApiError } from '../api/api-error.ts';
import {
  listActions,
  listReactions,
  type Catalogue,
} from '../catalogue/catalogue.ts';
import { Alert } from '../components/Alert.tsx';
import { useToast } from '../components/toast-context.ts';
import { useServer } from '../session/use-server.ts';
import { useTexts } from '../translations/use-texts.ts';
import { ConditionFields } from './ConditionFields.tsx';
import { findMessages } from './field-errors.ts';
import { FieldMessages } from './FieldMessages.tsx';
import { NodeFields } from './NodeFields.tsx';
import { ReactionList } from './ReactionList.tsx';
import { ReviewStep } from './ReviewStep.tsx';
import { SaveErrorSummary } from './SaveErrorSummary.tsx';
import { WizardProgress } from './WizardProgress.tsx';
import {
  WIZARD_STEPS,
  findFirstStepWithError,
  listStepsWithErrors,
  type WizardStep,
} from './wizard-steps.ts';
import {
  createEmptyDraft,
  toWorkflowRequest,
  type WorkflowDraft,
} from './workflow-draft.ts';

const NAME_FIELD_ID = 'name';
const LAST_STEP_INDEX = WIZARD_STEPS.length - 1;

type Direction = 'forward' | 'backward';

export function WorkflowBuilderForm({
  catalogue,
  onDraftChange,
}: {
  catalogue: Catalogue;
  onDraftChange?: (hasChanges: boolean) => void;
}) {
  const texts = useTexts();
  const navigate = useNavigate();
  const callWithSession = useServer();
  const showToast = useToast();
  const [emptyDraft] = useState<WorkflowDraft>(createEmptyDraft);
  const [draft, setDraft] = useState<WorkflowDraft>(emptyDraft);
  const [saveError, setSaveError] = useState<ApiError>();
  const [hasUnexpectedError, setHasUnexpectedError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<Direction>('forward');
  const [hasMoved, setHasMoved] = useState(false);
  const stepTitle = useRef<HTMLHeadingElement>(null);

  const step = WIZARD_STEPS[stepIndex]!;
  const isLastStep = stepIndex === LAST_STEP_INDEX;
  const fieldErrors = saveError?.fieldErrors ?? [];
  const nameMessages = findMessages(fieldErrors, NAME_FIELD_ID);
  const reactionChoices = listReactions(catalogue);

  useEffect(() => {
    onDraftChange?.(draft !== emptyDraft);
  }, [draft, emptyDraft, onDraftChange]);

  useEffect(() => {
    if (hasMoved) {
      stepTitle.current?.focus();
    }
  }, [stepIndex, hasMoved]);

  function goToStep(nextStep: WizardStep) {
    const nextIndex = WIZARD_STEPS.indexOf(nextStep);
    setDirection(nextIndex >= stepIndex ? 'forward' : 'backward');
    setStepIndex(nextIndex);
    setHasMoved(true);
  }

  function goToNextStep() {
    goToStep(WIZARD_STEPS[Math.min(stepIndex + 1, LAST_STEP_INDEX)]!);
  }

  function goToPreviousStep() {
    goToStep(WIZARD_STEPS[Math.max(stepIndex - 1, 0)]!);
  }

  async function saveWorkflow() {
    setIsSaving(true);
    setSaveError(undefined);
    setHasUnexpectedError(false);
    try {
      await callWithSession('/workflows', {
        method: 'POST',
        body: toWorkflowRequest(draft),
      });
      onDraftChange?.(false);
      showToast(texts.builderPage.saved(draft.name));
      await navigate('/workflows');
    } catch (error) {
      if (error instanceof ApiError) {
        setSaveError(error);
        goToStep(findFirstStepWithError(error.fieldErrors));
      } else {
        setHasUnexpectedError(true);
      }
    } finally {
      setIsSaving(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (isLastStep) {
      void saveWorkflow();
    } else {
      goToNextStep();
    }
  }

  return (
    <>
      <WizardProgress
        currentStep={step}
        stepsWithErrors={listStepsWithErrors(fieldErrors)}
        onSelect={goToStep}
      />
      {saveError && <SaveErrorSummary error={saveError} />}
      {hasUnexpectedError && (
        <Alert tone="danger" isAnnounced>
          {texts.errors.unexpected}
        </Alert>
      )}
      <form className="builder" onSubmit={submit}>
        <section
          key={step}
          className={`wizard-panel ${hasMoved ? `wizard-panel--${direction}` : ''}`}
          aria-labelledby="wizard-step-title"
        >
          <div className="wizard-panel__header">
            <p className="wizard-panel__count">
              {texts.builderPage.stepOf(stepIndex + 1, WIZARD_STEPS.length)}
            </p>
            <h2 id="wizard-step-title" ref={stepTitle} tabIndex={-1}>
              {texts.builderPage.stepTitles[step]}
            </h2>
            <p className="wizard-panel__description">
              {texts.builderPage.stepDescriptions[step]}
            </p>
          </div>

          {step === 'trigger' && (
            <>
              <div className="card builder-name">
                <div className="field">
                  <label htmlFor={NAME_FIELD_ID}>{texts.builderPage.name}</label>
                  <input
                    id={NAME_FIELD_ID}
                    value={draft.name}
                    aria-invalid={nameMessages.length > 0}
                    aria-describedby={`${NAME_FIELD_ID}-errors`}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  />
                  <FieldMessages id={`${NAME_FIELD_ID}-errors`} messages={nameMessages} />
                </div>
              </div>
              <NodeFields
                legend={texts.builderPage.trigger}
                node={draft.trigger}
                nodePath="definition.trigger"
                choices={listActions(catalogue)}
                catalogue={catalogue}
                availableKeys={[]}
                isFirstStep
                fieldErrors={fieldErrors}
                onChange={(trigger) => setDraft({ ...draft, trigger })}
              />
            </>
          )}

          {step === 'steps' && (
            <ReactionList
              title={texts.builderPage.steps}
              list="steps"
              draft={draft}
              catalogue={catalogue}
              choices={reactionChoices}
              fieldErrors={fieldErrors}
              onChange={setDraft}
            />
          )}

          {step === 'condition' && (
            <ConditionFields
              draft={draft}
              catalogue={catalogue}
              reactionChoices={reactionChoices}
              fieldErrors={fieldErrors}
              onChange={setDraft}
            />
          )}

          {step === 'review' && (
            <ReviewStep draft={draft} catalogue={catalogue} onEdit={goToStep} />
          )}
        </section>

        <div className="builder-actions">
          {stepIndex > 0 && (
            <button
              type="button"
              className="button button--secondary"
              onClick={goToPreviousStep}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {texts.builderPage.back}
            </button>
          )}
          {isLastStep ? (
            <button type="submit" className="button button--primary" disabled={isSaving}>
              {isSaving ? (
                <LoaderCircle className="spinner" size={16} aria-hidden="true" />
              ) : (
                <Check size={16} aria-hidden="true" />
              )}
              {texts.builderPage.save}
            </button>
          ) : (
            <button type="submit" className="button button--primary">
              {texts.builderPage.next}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
    </>
  );
}
