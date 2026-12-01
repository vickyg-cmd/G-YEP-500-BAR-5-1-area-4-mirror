import {
  ChevronRight,
  CircleCheck,
  CircleX,
  History,
  LoaderCircle,
  type LucideIcon,
} from 'lucide-react';
import { useTexts } from '../translations/use-texts.ts';
import { formatDateAndTime } from './format-date.ts';
import type { Run, RunNode } from './workflow-types.ts';

const OUTCOME_LOOK: Record<Run['outcome'], { tone: string; Icon: LucideIcon }> = {
  running: { tone: 'badge--neutral', Icon: LoaderCircle },
  succeeded: { tone: 'badge--success', Icon: CircleCheck },
  failed: { tone: 'badge--danger', Icon: CircleX },
};

/** The runs of one workflow, most recent first, as the server sends them. */
export function RunList({ runs }: { runs: Run[] }) {
  const texts = useTexts();
  if (runs.length === 0) {
    return (
      <div className="card empty-state">
        <span className="empty-state__icon" aria-hidden="true">
          <History size={22} />
        </span>
        <p className="empty-state__text">{texts.workflowPage.noRuns}</p>
      </div>
    );
  }
  return (
    <ol aria-label={texts.workflowPage.runsTitle} className="run-list">
      {runs.map((run) => {
        const { tone, Icon } = OUTCOME_LOOK[run.outcome];
        return (
          <li key={run.id}>
            {/* A <details> opens with the keyboard and tells screen readers
                whether it is open, with no code of ours. */}
            <details className="card run">
              <summary>
                <ChevronRight className="run__chevron" size={16} aria-hidden="true" />
                <time className="run__date" dateTime={run.startedAt}>
                  {formatDateAndTime(run.startedAt, texts.application.locale)}
                </time>
                <span className={`badge ${tone}`}>
                  <Icon
                    className={run.outcome === 'running' ? 'spinner' : undefined}
                    size={14}
                    aria-hidden="true"
                  />
                  {texts.workflowPage.outcome[run.outcome]}
                </span>
              </summary>
              <div className="run__body">
                {run.nodes.map((node) => (
                  <RunNodeDetails key={node.nodeId} node={node} />
                ))}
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
            </details>
          </li>
        );
      })}
    </ol>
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
