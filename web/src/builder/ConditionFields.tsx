import type { FieldError } from '../api/api-error.ts';
import type { Catalogue, NodeTypeChoice } from '../catalogue/catalogue.ts';
import { useTexts } from '../translations/use-texts.ts';
import { findMessages } from './field-errors.ts';
import { FieldMessages } from './FieldMessages.tsx';
import { describeKeyPath } from './key-path-label.ts';
import { ReactionList } from './ReactionList.tsx';
import {
  createEmptyCondition,
  listKeysForCondition,
  type ConditionOperator,
  type DraftCondition,
  type WorkflowDraft,
} from './workflow-draft.ts';

const CONDITION_PATH = 'definition.condition';
const TOGGLE_ID = 'add-condition';

interface ConditionFieldsProps {
  draft: WorkflowDraft;
  catalogue: Catalogue;
  reactionChoices: NodeTypeChoice[];
  fieldErrors: FieldError[];
  onChange: (draft: WorkflowDraft) => void;
}

export function ConditionFields({
  draft,
  catalogue,
  reactionChoices,
  fieldErrors,
  onChange,
}: ConditionFieldsProps) {
  const texts = useTexts();
  const condition = draft.condition;

  function toggleCondition(isWanted: boolean) {
    onChange({
      ...draft,
      condition: isWanted ? createEmptyCondition() : undefined,
    });
  }

  function changeCondition(changes: Partial<DraftCondition>) {
    if (condition) {
      onChange({ ...draft, condition: { ...condition, ...changes } });
    }
  }

  return (
    <section className="builder-section">
      <div className="card condition-switch">
        <input
          id={TOGGLE_ID}
          type="checkbox"
          checked={condition !== undefined}
          onChange={(event) => toggleCondition(event.target.checked)}
        />
        <label htmlFor={TOGGLE_ID}>{texts.builderPage.addCondition}</label>
      </div>
      <FieldMessages
        id={`${CONDITION_PATH}-errors`}
        messages={findMessages(fieldErrors, CONDITION_PATH)}
      />
      {condition && (
        <>
          <fieldset className="card condition-grid">
            <legend>{texts.builderPage.condition}</legend>
            <div>
              <ConditionValueField
                condition={condition}
                keyPaths={listKeysForCondition(draft, catalogue)}
                fieldErrors={fieldErrors}
                onChange={(left) => changeCondition({ left })}
              />
            </div>
            <div>
              <label htmlFor={`${CONDITION_PATH}.operator`}>
                {texts.builderPage.conditionOperator}
              </label>
              <select
                id={`${CONDITION_PATH}.operator`}
                value={condition.operator}
                onChange={(event) =>
                  changeCondition({
                    operator: event.target.value as ConditionOperator,
                  })
                }
              >
                <option value="equals">{texts.builderPage.equals}</option>
                <option value="contains">{texts.builderPage.contains}</option>
              </select>
            </div>
            <div>
              <ConditionTextField
                condition={condition}
                fieldErrors={fieldErrors}
                onChange={(right) => changeCondition({ right })}
              />
            </div>
          </fieldset>
          <div className="branches">
            <ReactionList
              title={texts.builderPage.thenReactions}
              list="then"
              draft={draft}
              catalogue={catalogue}
              choices={reactionChoices}
              fieldErrors={fieldErrors}
              onChange={onChange}
            />
            <ReactionList
              title={texts.builderPage.elseReactions}
              list="else"
              draft={draft}
              catalogue={catalogue}
              choices={reactionChoices}
              fieldErrors={fieldErrors}
              onChange={onChange}
            />
          </div>
        </>
      )}
    </section>
  );
}

function ConditionValueField({
  condition,
  keyPaths,
  fieldErrors,
  onChange,
}: {
  condition: DraftCondition;
  keyPaths: string[];
  fieldErrors: FieldError[];
  onChange: (left: string) => void;
}) {
  const texts = useTexts();
  const fieldId = `${CONDITION_PATH}.left`;
  const messages = findMessages(fieldErrors, fieldId);
  return (
    <>
      <label htmlFor={fieldId}>{texts.builderPage.conditionValue}</label>
      <select
        id={fieldId}
        value={condition.left}
        aria-invalid={messages.length > 0}
        aria-describedby={`${fieldId}-errors`}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{texts.builderPage.chooseValue}</option>
        {keyPaths.map((keyPath) => {
          const { name, source } = describeKeyPath(keyPath, texts);
          return (
            <option key={keyPath} value={keyPath}>
              {`${name}, ${source}`}
            </option>
          );
        })}
      </select>
      <FieldMessages id={`${fieldId}-errors`} messages={messages} />
    </>
  );
}

function ConditionTextField({
  condition,
  fieldErrors,
  onChange,
}: {
  condition: DraftCondition;
  fieldErrors: FieldError[];
  onChange: (right: string) => void;
}) {
  const texts = useTexts();
  const fieldId = `${CONDITION_PATH}.right`;
  const messages = findMessages(fieldErrors, fieldId);
  return (
    <>
      <label htmlFor={fieldId}>{texts.builderPage.conditionText}</label>
      <input
        id={fieldId}
        value={condition.right}
        aria-invalid={messages.length > 0}
        aria-describedby={`${fieldId}-errors`}
        onChange={(event) => onChange(event.target.value)}
      />
      <FieldMessages id={`${fieldId}-errors`} messages={messages} />
    </>
  );
}
