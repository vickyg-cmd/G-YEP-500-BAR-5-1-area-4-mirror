import {
  ChevronDown,
  CircleCheck,
  CircleX,
  ExternalLink,
  History,
  LoaderCircle,
  Split,
  type LucideIcon,
} from 'lucide-react';
import { toReadableName } from '../builder/key-path-label.ts';
import { splitKeyPath } from '../builder/workflow-draft.ts';
import type { Catalogue } from '../catalogue/catalogue.ts';
import { useTexts } from '../translations/use-texts.ts';
import {
  formatDateAndTime,
  formatDuration,
  formatRelative,
  isIsoDate,
} from './format-date.ts';
import { branchOf, lookOfNode } from './node-look.ts';
import { durationOf } from './run-stats.ts';
import type { Run, RunNode, WorkflowDefinition } from './workflow-types.ts';

const OUTCOME_LOOK: Record<Run['outcome'], { tone: string; Icon: LucideIcon }> = {
  running: { tone: 'neutral', Icon: LoaderCircle },
  succeeded: { tone: 'success', Icon: CircleCheck },
  failed: { tone: 'danger', Icon: CircleX },
};

interface RunListProps {
  runs: Run[];
  definition: WorkflowDefinition | undefined;
  catalogue: Catalogue | undefined;
  now: number;
}

export function RunList({ runs, definition, catalogue, now }: RunListProps) {
  const texts = useTexts();
  if (runs.length === 0) {
    return (
      <div className="card empty-state">
        <span className="empty-state__icon" aria-hidden="true">
          <History size={22} />
        </span>
        <p className="empty-state__title">{texts.workflowPage.noRuns}</p>
        <p className="empty-state__text">{texts.workflowPage.noRunsHint}</p>
      </div>
    );
  }
  return (
    <ol aria-label={texts.workflowPage.runsTitle} className="run-list">
      {runs.map((run, index) => (
        <li key={run.id}>
          <RunCard
            run={run}
            definition={definition}
            catalogue={catalogue}
            now={now}
            isOpen={index === 0}
          />
        </li>
      ))}
    </ol>
  );
}

interface RunCardProps {
  run: Run;
  definition: WorkflowDefinition | undefined;
  catalogue: Catalogue | undefined;
  now: number;
  isOpen: boolean;
}

function RunCard({ run, definition, catalogue, now, isOpen }: RunCardProps) {
  const texts = useTexts();
  const page = texts.workflowPage;
  const { tone, Icon } = OUTCOME_LOOK[run.outcome];
  const duration = durationOf(run);
  const conditionIndex = findConditionIndex(run, definition);
  return (
    <details className={`card run run--${tone}`} open={isOpen}>
      <summary>
        <span className="run__status" aria-hidden="true">
          <Icon className={run.outcome === 'running' ? 'spinner' : undefined} size={18} />
        </span>
        <span className="run__when">
          <time className="run__date" dateTime={run.startedAt}>
            {formatDateAndTime(run.startedAt, texts.application.locale)}
          </time>
          <span className="run__meta">
            {formatRelative(run.startedAt, now, texts.application.locale)}
            {' · '}
            {page.stepCount(run.nodes.length)}
            {duration !== undefined && ` · ${page.tookTime(formatDuration(duration))}`}
          </span>
        </span>
        <span className={`badge badge--${tone}`}>{page.outcome[run.outcome]}</span>
        <ChevronDown className="run__chevron" size={18} aria-hidden="true" />
      </summary>
      <ol className="timeline">
        {run.nodes.slice(0, conditionIndex).map((node) => (
          <NodeItem key={node.nodeId} node={node} definition={definition} catalogue={catalogue} />
        ))}
        {run.condition && <ConditionItem run={run} definition={definition} />}
        {run.nodes.slice(conditionIndex).map((node) => (
          <NodeItem key={node.nodeId} node={node} definition={definition} catalogue={catalogue} />
        ))}
      </ol>
    </details>
  );
}

function findConditionIndex(run: Run, definition: WorkflowDefinition | undefined): number {
  const firstBranchNode = run.nodes.findIndex(
    (node) => branchOf(node.nodeId, definition) !== undefined,
  );
  return firstBranchNode === -1 ? run.nodes.length : firstBranchNode;
}

function ConditionItem({
  run,
  definition,
}: {
  run: Run;
  definition: WorkflowDefinition | undefined;
}) {
  const page = useTexts().workflowPage;
  const condition = definition?.condition;
  const error = run.condition?.error;
  const result = error ?? (run.condition?.result ? page.conditionTrue : page.conditionFalse);
  const tone = error ? 'danger' : run.condition?.result ? 'success' : 'neutral';
  return (
    <li className={`timeline__item timeline__item--condition timeline__item--${tone}`}>
      <span className="timeline__icon" aria-hidden="true">
        <Split size={18} />
      </span>
      <p className="timeline__condition">
        <strong>{page.condition}</strong>
        {condition && (
          <span className="timeline__test">
            {page.conditionSentence(
              toReadableName(splitKeyPath(condition.left).key),
              page.operators[condition.operator],
              condition.right,
            )}
          </span>
        )}
        <span>{result}</span>
      </p>
    </li>
  );
}

function NodeItem({
  node,
  definition,
  catalogue,
}: {
  node: RunNode;
  definition: WorkflowDefinition | undefined;
  catalogue: Catalogue | undefined;
}) {
  const page = useTexts().workflowPage;
  const { title, serviceName, Icon } = lookOfNode(node.nodeId, definition, catalogue);
  return (
    <li className={`timeline__item timeline__item--${node.error ? 'danger' : 'success'}`}>
      <span className="timeline__icon" aria-hidden="true">
        <Icon size={18} />
      </span>
      <section aria-label={title} className="timeline__card">
        <header className="timeline__header">
          {serviceName && <span className="timeline__service">{serviceName}</span>}
          <h3>{title}</h3>
          <code className="timeline__id">{node.nodeId}</code>
        </header>
        <div className="timeline__values">
          <Values caption={page.received} values={node.input} />
          <Values caption={page.produced} values={node.output} />
        </div>
        {node.error && (
          <p className="timeline__error">
            <strong>{page.nodeError}:</strong> {node.error}
          </p>
        )}
      </section>
    </li>
  );
}

function Values({ caption, values }: { caption: string; values: Record<string, string> }) {
  const texts = useTexts();
  const entries = Object.entries(values).filter(([, value]) => value !== '');
  return (
    <section className="values" aria-label={caption}>
      <h4 className="values__caption">{caption}</h4>
      {entries.length === 0 ? (
        <p className="values__empty">{texts.workflowPage.nothing}</p>
      ) : (
        <dl>
          {entries.map(([key, value]) => (
            <div key={key} className="values__row">
              <dt>{toReadableName(key)}</dt>
              <dd>
                <ValueText value={value} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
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
