import { CircleCheck, CircleX, History, LoaderCircle, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useTexts } from '../translations/use-texts.ts';
import { FlowGraph } from './FlowGraph.tsx';
import { formatDateAndTime } from './format-date.ts';
import { CONDITION_ID, runFlow } from './run-flow.ts';
import type { Run, RunNode, WorkflowDefinition } from './workflow-types.ts';

const OUTCOME_LOOK: Record<Run['outcome'], { tone: string; Icon: LucideIcon }> = {
  running: { tone: 'badge--neutral', Icon: LoaderCircle },
  succeeded: { tone: 'badge--success', Icon: CircleCheck },
  failed: { tone: 'badge--danger', Icon: CircleX },
};

/**
 * The runs of one workflow, most recent first, as the server sends them: the
 * list, the drawing of the chosen run, and what the chosen step received and
 * produced.
 */
export function RunList({ runs, definition }: { runs: Run[]; definition?: WorkflowDefinition }) {
  const texts = useTexts();
  const [runId, setRunId] = useState<string>();
  const [nodeId, setNodeId] = useState<string>();
  const run = runs.find((candidate) => candidate.id === runId) ?? runs[0];
  if (!run) {
    return (
      <div className="card empty-state">
        <span className="empty-state__icon" aria-hidden="true">
          <History size={22} />
        </span>
        <p className="empty-state__text">{texts.workflowPage.noRuns}</p>
      </div>
    );
  }
  const flow = runFlow(definition, run, texts);
  // A failed step is what the user comes to see, then the first one.
  const node =
    run.nodes.find((candidate) => candidate.nodeId === nodeId) ??
    run.nodes.find((candidate) => candidate.error) ??
    run.nodes[0];
  const selectedId = nodeId === CONDITION_ID ? CONDITION_ID : node?.nodeId;

  return (
    <div className="run-view">
      <ol aria-label={texts.workflowPage.runsTitle} className="run-view__runs">
        {runs.map((item) => {
          const { tone, Icon } = OUTCOME_LOOK[item.outcome];
          return (
            <li key={item.id}>
              <button
                type="button"
                className="run-button"
                aria-pressed={item.id === run.id}
                onClick={() => {
                  setRunId(item.id);
                  setNodeId(undefined);
                }}
              >
                <time dateTime={item.startedAt}>
                  {formatDateAndTime(item.startedAt, texts.application.locale)}
                </time>
                <span className={`badge ${tone}`}>
                  <Icon
                    className={item.outcome === 'running' ? 'spinner' : undefined}
                    size={14}
                    aria-hidden="true"
                  />
                  {texts.workflowPage.outcome[item.outcome]}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="canvas">
        {flow && (
          <FlowGraph
            flow={flow}
            selectedId={selectedId}
            onSelect={setNodeId}
            thenLabel={texts.workflowPage.ifTrue}
            elseLabel={texts.workflowPage.otherwise}
          />
        )}
      </div>

      <div className="card run-view__panel">
        {selectedId !== CONDITION_ID && node && <RunNodeDetails node={node} />}
        {run.condition && (
          <p className="run__condition">
            {texts.workflowPage.condition}:{' '}
            {run.condition.error ??
              (run.condition.result
                ? texts.workflowPage.conditionTrue
                : texts.workflowPage.conditionFalse)}
          </p>
        )}
      </div>
    </div>
  );
}

function RunNodeDetails({ node }: { node: RunNode }) {
  const texts = useTexts();
  return (
    <section aria-label={node.nodeId} className="run-node">
      <h3>{node.nodeId}</h3>
      <Values caption={texts.workflowPage.received} values={node.input} />
      <Values caption={texts.workflowPage.produced} values={node.output} />
      {node.error && (
        <p className="run-node__error">
          {texts.workflowPage.nodeError}: {node.error}
        </p>
      )}
    </section>
  );
}

function Values({ caption, values }: { caption: string; values: Record<string, string> }) {
  const texts = useTexts();
  const entries = Object.entries(values);
  return (
    <table className="values">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{texts.workflowPage.key}</th>
          <th scope="col">{texts.workflowPage.value}</th>
        </tr>
      </thead>
      <tbody>
        {entries.length === 0 ? (
          <tr>
            <td colSpan={2} className="values__empty">
              {texts.workflowPage.nothing}
            </td>
          </tr>
        ) : (
          entries.map(([key, value]) => (
            <tr key={key}>
              <th scope="row">{key}</th>
              <td>
                {value === '' ? (
                  <span className="values__empty">{texts.workflowPage.emptyValue}</span>
                ) : (
                  value
                )}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}
