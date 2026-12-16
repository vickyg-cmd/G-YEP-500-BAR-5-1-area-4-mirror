import { Workflow as WorkflowIcon } from 'lucide-react';
import { Link } from 'react-router';
import { ServiceIcon } from '../components/ServiceIcon.tsx';
import { useTexts } from '../translations/use-texts.ts';
import { useState } from 'react';
import { formatDate, formatRelative } from './format-date.ts';
import { serviceOf } from './node-names.ts';
import { useServerData } from './use-server-data.ts';
import type { Run, Workflow, WorkflowSummary } from './workflow-types.ts';
import { WorkflowToggle } from './WorkflowToggle.tsx';

const TONES = { running: 'neutral', succeeded: 'success', failed: 'danger' } as const;

/**
 * One line of the list. The services and the last run need one call each per
 * workflow; if one fails, the row simply does not show that part.
 */
export function WorkflowRow({
  workflow,
  onChange,
}: {
  workflow: WorkflowSummary;
  onChange: (workflow: WorkflowSummary) => void;
}) {
  const texts = useTexts();
  const [now] = useState(() => Date.now());
  const path = `/workflows/${workflow.id}`;
  const [details] = useServerData<Workflow>(path);
  const [runs] = useServerData<Run[]>(`${path}/runs`);
  const definition = details.status === 'loaded' ? details.data.definition : undefined;
  const services = definition
    ? [
        ...new Set(
          [
            definition.trigger,
            ...definition.steps,
            ...(definition.condition?.then ?? []),
            ...(definition.condition?.else ?? []),
          ].map((node) => serviceOf(node.type)),
        ),
      ]
    : [];
  const lastRun = runs.status === 'loaded' ? runs.data[0] : undefined;
  const nameId = `workflow-${workflow.id}`;

  return (
    <li className="card workflow-row">
      <span className="workflow-row__services" aria-hidden="true">
        {services.length > 0 ? (
          services.map((service) => <ServiceIcon key={service} service={service} />)
        ) : (
          <span className="service-icon">
            <WorkflowIcon size={20} />
          </span>
        )}
      </span>
      <div className="workflow-row__title">
        <Link id={nameId} to={path} className="workflow-row__name">
          {workflow.name}
        </Link>
        <span className="workflow-row__date">
          {texts.workflows.created(formatDate(workflow.createdAt, texts.application.locale))}
        </span>
      </div>
      <div className="workflow-row__side">
        {runs.status === 'loaded' && (
          <span className="workflow-row__last">
            <span className="workflow-row__last-label">{texts.workflowsPage.lastRun}</span>
            {lastRun ? (
              <span className={`workflow-row__outcome workflow-row__outcome--${TONES[lastRun.outcome]}`}>
                {texts.workflowPage.outcome[lastRun.outcome]}
                <time dateTime={lastRun.startedAt}>
                  {formatRelative(lastRun.startedAt, now, texts.application.locale)}
                </time>
              </span>
            ) : (
              <span className="workflow-row__outcome">{texts.workflowsPage.notYet}</span>
            )}
          </span>
        )}
        <WorkflowToggle workflow={workflow} nameId={nameId} onChange={onChange} asSwitch />
      </div>
    </li>
  );
}
