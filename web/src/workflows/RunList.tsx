import { CircleCheck, CircleX, ExternalLink, History, LoaderCircle, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { toReadableName } from '../builder/key-path-label.ts';
import { useTexts } from '../translations/use-texts.ts';
import { FlowGraph } from './FlowGraph.tsx';
import { formatDateAndTime, formatDuration, formatRelative, isIsoDate } from './format-date.ts';
import { nodeName, serviceName } from './node-names.ts';
import { CONDITION_ID, runFlow } from './run-flow.ts';
import { durationOf } from './run-stats.ts';
import type { DefinitionNode, Run, RunNode, WorkflowDefinition } from './workflow-types.ts';

const OUTCOME_LOOK: Record<Run['outcome'], { tone: string; Icon: LucideIcon }> = {
  running: { tone: 'neutral', Icon: LoaderCircle },
  succeeded: { tone: 'success', Icon: CircleCheck },
  failed: { tone: 'danger', Icon: CircleX },
};

/**
 * The runs of one workflow, most recent first, as the server sends them: the
 * list, the drawing of the chosen run, and what the chosen step received and
 * produced.
 */
export function RunList({
  runs,
  definition,
  now,
}: {
  runs: Run[];
  definition?: WorkflowDefinition;
  now: number;
}) {
  const texts = useTexts();
  const locale = texts.application.locale;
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
          const duration = durationOf(item);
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
                <Icon
                  className={`run-button__icon run-button__icon--${tone}${item.outcome === 'running' ? ' spinner' : ''}`}
                  size={18}
                  aria-hidden="true"
                />
                <span className="run-button__text">
                  <time dateTime={item.startedAt}>
                    {formatDateAndTime(item.startedAt, locale)}
                  </time>
                  <span className="run-button__meta">
                    {formatRelative(item.startedAt, now, locale)}
                    {duration !== undefined &&
                      `, ${texts.workflowPage.tookTime(formatDuration(duration, locale))}`}
                  </span>
                  <span className="visually-hidden">{texts.workflowPage.outcome[item.outcome]}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="canvas">
        {flow && (
          <FlowGraph
            key={run.id}
            flow={flow}
            selectedId={selectedId}
            onSelect={setNodeId}
            thenLabel={texts.workflowPage.ifTrue}
            elseLabel={texts.workflowPage.otherwise}
          />
        )}
      </div>

      <div className="card run-view__panel">
        {selectedId !== CONDITION_ID && node && (
          <RunNodeDetails
            key={`${run.id}-${node.nodeId}`}
            node={node}
            definitionNode={findDefinitionNode(definition, node.nodeId)}
          />
        )}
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

function findDefinitionNode(
  definition: WorkflowDefinition | undefined,
  nodeId: string,
): DefinitionNode | undefined {
  if (!definition) {
    return undefined;
  }
  return [
    definition.trigger,
    ...definition.steps,
    ...(definition.condition?.then ?? []),
    ...(definition.condition?.else ?? []),
  ].find((candidate) => candidate.id === nodeId);
}

function RunNodeDetails({ node, definitionNode }: { node: RunNode; definitionNode?: DefinitionNode }) {
  const texts = useTexts();
  const title = definitionNode ? nodeName(definitionNode.type) : node.nodeId;
  return (
    <section aria-label={title} className="run-node">
      <header className="run-node__header">
        {definitionNode && (
          <span className="run-node__service">{serviceName(definitionNode.type)}</span>
        )}
        <h3>{title}</h3>
      </header>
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
              <th scope="row">{toReadableName(key)}</th>
              <td>
                {value === '' ? (
                  <span className="values__empty">{texts.workflowPage.emptyValue}</span>
                ) : (
                  <ValueText value={value} />
                )}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

function ValueText({ value }: { value: string }) {
  const texts = useTexts();
  if (isIsoDate(value)) {
    return <time dateTime={value}>{formatDateAndTime(value, texts.application.locale)}</time>;
  }
  if (/^https?:\/\//.test(value)) {
    return (
      <a href={value} target="_blank" rel="noreferrer" className="values__link">
        {value.replace(/^https?:\/\//, '')}
        <ExternalLink size={13} aria-hidden="true" />
      </a>
    );
  }
  return <>{value}</>;
}
