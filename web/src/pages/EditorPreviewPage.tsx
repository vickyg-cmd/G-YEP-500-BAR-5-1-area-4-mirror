import { Plus } from 'lucide-react';
import { useState } from 'react';
import { ServiceIcon } from '../components/ServiceIcon.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { useTexts } from '../translations/use-texts.ts';
import { FlowGraph, type Flow } from '../workflows/FlowGraph.tsx';

// Sample screen of the node editor. Nothing is loaded or saved: workflows are
// still created with the builder (docs/adr/0006-workflow-builder.md).

const VALUES = ['repo', 'number', 'title', 'url', 'labels', 'author'].map((key) => `{{ trigger.${key} }}`);

const STEP_CHOICES = [
  { service: 'todoist', name: 'Todoist', event: 'createTask' },
  { service: 'todoist', name: 'Todoist', event: 'completeTask' },
  { service: 'github', name: 'GitHub', event: 'comment' },
  { service: 'github', name: 'GitHub', event: 'createIssue' },
  { service: 'dropbox', name: 'Dropbox', event: 'upload' },
  { service: 'notion', name: 'Notion', event: 'addRow' },
] as const;

/** What the panel on the right is about: a node of the drawing, or "add". */
type Selected = string;

export function EditorPreviewPage() {
  const texts = useTexts();
  const page = texts.editorPage;
  const [selected, setSelected] = useState<Selected>('trigger');

  const step = (id: string, service: string, name: string, label: string) => ({ id, service, kind: name, label });
  const flow: Flow = {
    trigger: step('trigger', 'github', 'GitHub', page.events.assigned),
    steps: [],
    condition: {
      node: { id: 'condition', kind: texts.workflowPage.condition, label: texts.builderPage.conditionSentence('trigger.labels', texts.builderPage.contains, 'bug') },
      then: [
        step('task', 'todoist', 'Todoist', page.events.createTask),
        step('comment', 'github', 'GitHub', page.events.comment),
        step('row', 'notion', 'Notion', page.events.addRow),
        step('file', 'dropbox', 'Dropbox', page.events.upload),
      ],
      otherwise: [step('read', 'todoist', 'Todoist', page.events.createTask)],
    },
  };
  const addButton = (
    <button type="button" className="add-step" aria-label={page.addStep} onClick={() => setSelected('add')}>
      <Plus size={16} aria-hidden="true" />
    </button>
  );

  return (
    <>
      <PageHeader
        title={page.title}
        description={page.description}
        actions={
          <button type="button" className="button button--primary" aria-disabled="true">
            {page.save}
          </button>
        }
      />
      <div className="editor">
        <div className="canvas">
          <FlowGraph
            flow={flow}
            selectedId={selected}
            onSelect={setSelected}
            thenLabel={texts.workflowPage.ifTrue}
            elseLabel={texts.workflowPage.otherwise}
            after={addButton}
          />
        </div>
        <section className="card editor__panel" aria-label={page.settings}>
          {selected === 'add' ? (
            <AddStepPanel />
          ) : selected === 'condition' ? (
            <ConditionPanel />
          ) : selected === 'trigger' ? (
            <TriggerPanel />
          ) : (
            <ReactionPanel key={selected} />
          )}
        </section>
      </div>
    </>
  );
}

function TriggerPanel() {
  const page = useTexts().editorPage;
  return (
    <>
      <h2>{page.events.assigned}</h2>
      <div>
        <label htmlFor="editor-service">{page.service}</label>
        <select id="editor-service">
          <option>GitHub</option>
        </select>
      </div>
      <div>
        <label htmlFor="editor-event">{page.event}</label>
        <select id="editor-event">
          <option>{page.events.assigned}</option>
        </select>
      </div>
      <p className="badge badge--success">{page.accountConnected}</p>
      <Values label={page.laterSteps} />
    </>
  );
}

function ConditionPanel() {
  const texts = useTexts();
  const page = texts.editorPage;
  return (
    <>
      <h2>{texts.workflowPage.condition}</h2>
      <div>
        <label htmlFor="editor-value">{texts.builderPage.conditionValue}</label>
        <select id="editor-value">
          <option>{'{{ trigger.labels }}'}</option>
        </select>
      </div>
      <div>
        <label htmlFor="editor-test">{texts.builderPage.conditionOperator}</label>
        <select id="editor-test">
          <option>{texts.builderPage.contains}</option>
          <option>{texts.builderPage.equals}</option>
        </select>
      </div>
      <div>
        <label htmlFor="editor-text">{texts.builderPage.conditionText}</label>
        <input id="editor-text" defaultValue="bug" />
      </div>
      <p className="editor__hint">{page.oneCondition}</p>
    </>
  );
}

function ReactionPanel() {
  const page = useTexts().editorPage;
  const [content, setContent] = useState(page.sampleContent);
  return (
    <>
      <h2>{page.events.createTask}</h2>
      <div>
        <label htmlFor="editor-content">{page.content}</label>
        <input id="editor-content" value={content} onChange={(event) => setContent(event.target.value)} />
      </div>
      <Values label={page.valuesToUse} onPick={(value) => setContent((current) => `${current} ${value}`)} />
    </>
  );
}

function AddStepPanel() {
  const page = useTexts().editorPage;
  const [search, setSearch] = useState('');
  const shown = STEP_CHOICES.filter((choice) =>
    `${choice.name} ${page.events[choice.event]}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <h2>{page.addStep}</h2>
      <div>
        <label htmlFor="editor-search">{page.search}</label>
        <input id="editor-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>
      <ul className="editor__choices">
        {shown.map((choice) => (
          <li key={choice.event}>
            <button type="button" className="editor__choice" aria-disabled="true">
              <ServiceIcon service={choice.service} />
              <span>
                <strong>{choice.name}</strong>
                <br />
                {page.events[choice.event]}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Values({ label, onPick }: { label: string; onPick?: (value: string) => void }) {
  return (
    <div>
      <p className="editor__hint">{label}</p>
      <ul className="editor__values">
        {VALUES.map((value) => (
          <li key={value}>
            {onPick ? (
              <button type="button" onClick={() => onPick(value)}>
                <code>{value}</code>
              </button>
            ) : (
              <code>{value}</code>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
