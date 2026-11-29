import { useTexts } from '../translations/use-texts.ts';
import type { Run, RunNode } from './workflow-types.ts';

/** The runs of one workflow, most recent first, as the server sends them. */
export function RunList({ runs }: { runs: Run[] }) {
  const texts = useTexts();
  if (runs.length === 0) {
    return <p>{texts.workflowPage.noRuns}</p>;
  }
  return (
    <ol aria-label={texts.workflowPage.runsTitle}>
      {runs.map((run) => (
        <li key={run.id}>
          {/* A <details> opens with the keyboard and tells screen readers
              whether it is open, with no code of ours. */}
          <details>
            <summary>
              <time dateTime={run.startedAt}>{formatDate(run.startedAt, texts.application.locale)}</time>
              {' · '}
              {texts.workflowPage.outcome[run.outcome]}
            </summary>
            {run.nodes.map((node) => (
              <RunNodeDetails key={node.nodeId} node={node} />
            ))}
            {run.condition && (
              <p>
                {texts.workflowPage.condition}:{' '}
                {run.condition.error ??
                  (run.condition.result
                    ? texts.workflowPage.conditionTrue
                    : texts.workflowPage.conditionFalse)}
              </p>
            )}
          </details>
        </li>
      ))}
    </ol>
  );
}

function RunNodeDetails({ node }: { node: RunNode }) {
  const texts = useTexts();
  return (
    <section aria-label={node.nodeId}>
      <h3>{node.nodeId}</h3>
      <Values caption={texts.workflowPage.received} values={node.input} />
      <Values caption={texts.workflowPage.produced} values={node.output} />
      {node.error && (
        <p>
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
    <table>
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
            <td colSpan={2}>{texts.workflowPage.nothing}</td>
          </tr>
        ) : (
          entries.map(([key, value]) => (
            <tr key={key}>
              <th scope="row">{key}</th>
              <td>{value}</td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

function formatDate(isoDate: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(new Date(isoDate));
}
