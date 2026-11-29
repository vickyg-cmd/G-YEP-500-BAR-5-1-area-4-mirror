import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { ApiError } from '../api/api-error.ts';
import {
  listActions,
  listReactions,
  type Catalogue,
} from '../catalogue/catalogue.ts';
import { useServer } from '../session/use-server.ts';
import { useTexts } from '../translations/use-texts.ts';
import { ConditionFields } from './ConditionFields.tsx';
import { findMessages } from './field-errors.ts';
import { FieldMessages } from './FieldMessages.tsx';
import { NodeFields } from './NodeFields.tsx';
import { ReactionList } from './ReactionList.tsx';
import { SaveErrorSummary } from './SaveErrorSummary.tsx';
import {
  createEmptyDraft,
  toWorkflowRequest,
  type WorkflowDraft,
} from './workflow-draft.ts';

const NAME_FIELD_ID = 'name';

export function WorkflowBuilderForm({ catalogue }: { catalogue: Catalogue }) {
  const texts = useTexts();
  const navigate = useNavigate();
  const callWithSession = useServer();
  const [draft, setDraft] = useState<WorkflowDraft>(createEmptyDraft);
  const [saveError, setSaveError] = useState<ApiError>();

  const fieldErrors = saveError?.fieldErrors ?? [];
  const nameMessages = findMessages(fieldErrors, NAME_FIELD_ID);
  const reactionChoices = listReactions(catalogue);

  async function saveWorkflow(event: FormEvent) {
    event.preventDefault();
    try {
      await callWithSession('/workflows', {
        method: 'POST',
        body: toWorkflowRequest(draft),
      });
      await navigate('/workflows');
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error;
      }
      setSaveError(error);
    }
  }

  return (
    <>
      {saveError && <SaveErrorSummary error={saveError} />}
      <form onSubmit={(event) => void saveWorkflow(event)}>
        <label htmlFor={NAME_FIELD_ID}>{texts.builderPage.name}</label>
        <input
          id={NAME_FIELD_ID}
          value={draft.name}
          aria-invalid={nameMessages.length > 0}
          aria-describedby={`${NAME_FIELD_ID}-errors`}
          onChange={(event) => setDraft({ ...draft, name: event.target.value })}
        />
        <FieldMessages id={`${NAME_FIELD_ID}-errors`} messages={nameMessages} />
        <NodeFields
          legend={texts.builderPage.trigger}
          node={draft.trigger}
          nodePath="definition.trigger"
          choices={listActions(catalogue)}
          catalogue={catalogue}
          availableKeys={[]}
          fieldErrors={fieldErrors}
          onChange={(trigger) => setDraft({ ...draft, trigger })}
        />
        <ReactionList
          title={texts.builderPage.steps}
          list="steps"
          draft={draft}
          catalogue={catalogue}
          choices={reactionChoices}
          fieldErrors={fieldErrors}
          onChange={setDraft}
        />
        <ConditionFields
          draft={draft}
          catalogue={catalogue}
          reactionChoices={reactionChoices}
          fieldErrors={fieldErrors}
          onChange={setDraft}
        />
        <button type="submit">{texts.builderPage.save}</button>
      </form>
    </>
  );
}
