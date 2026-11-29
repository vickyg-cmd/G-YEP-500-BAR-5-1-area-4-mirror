import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { callServer } from '../api/api-client.ts';
import { ApiError, type FieldError } from '../api/api-error.ts';
import { ConditionFields } from '../builder/ConditionFields.tsx';
import { findMessages } from '../builder/field-errors.ts';
import { FieldMessages } from '../builder/FieldMessages.tsx';
import { NodeFields } from '../builder/NodeFields.tsx';
import { ReactionList } from '../builder/ReactionList.tsx';
import {
  createEmptyDraft,
  toWorkflowRequest,
  type WorkflowDraft,
} from '../builder/workflow-draft.ts';
import {
  fetchCatalogue,
  listActions,
  listReactions,
  type Catalogue,
} from '../catalogue/catalogue.ts';
import { PageTitle } from '../components/PageTitle.tsx';
import { useTexts } from '../translations/use-texts.ts';

const NAME_FIELD_ID = 'name';

export function WorkflowBuilderPage() {
  const texts = useTexts();
  const navigate = useNavigate();
  const [catalogue, setCatalogue] = useState<Catalogue>();
  const [hasLoadFailed, setHasLoadFailed] = useState(false);
  const [draft, setDraft] = useState<WorkflowDraft>(createEmptyDraft);
  const [saveError, setSaveError] = useState<ApiError>();

  useEffect(() => {
    fetchCatalogue()
      .then(setCatalogue)
      .catch(() => setHasLoadFailed(true));
  }, []);

  async function saveWorkflow(event: FormEvent) {
    event.preventDefault();
    try {
      await callServer('/workflows', {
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

  if (hasLoadFailed) {
    return (
      <>
        <PageTitle title={texts.builderPage.title} />
        <p role="alert">{texts.builderPage.loadFailed}</p>
      </>
    );
  }
  if (!catalogue) {
    return (
      <>
        <PageTitle title={texts.builderPage.title} />
        <p>{texts.builderPage.loading}</p>
      </>
    );
  }

  const fieldErrors: FieldError[] = saveError?.fieldErrors ?? [];
  const nameMessages = findMessages(fieldErrors, NAME_FIELD_ID);
  const reactionChoices = listReactions(catalogue);

  return (
    <>
      <PageTitle title={texts.builderPage.title} />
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

function SaveErrorSummary({ error }: { error: ApiError }) {
  const texts = useTexts();
  return (
    <div role="alert">
      <p>{texts.builderPage.notSaved}</p>
      <ul>
        {error.fieldErrors.length === 0 ? (
          <li>{error.message}</li>
        ) : (
          error.fieldErrors.map((fieldError) => (
            <li key={`${fieldError.path} ${fieldError.message}`}>
              {`${fieldError.path}: ${fieldError.message}`}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
