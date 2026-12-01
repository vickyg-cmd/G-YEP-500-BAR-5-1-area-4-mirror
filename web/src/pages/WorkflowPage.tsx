import { ArrowLeft, SearchX } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import type { Catalogue } from '../catalogue/catalogue.ts';
import { Loading } from '../components/Loading.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageTitle } from '../components/PageTitle.tsx';
import { useTexts } from '../translations/use-texts.ts';
import { formatDate } from '../workflows/format-date.ts';
import { LoadFailed } from '../workflows/LoadFailed.tsx';
import { RunList } from '../workflows/RunList.tsx';
import { RunStats } from '../workflows/RunStats.tsx';
import { useServerData } from '../workflows/use-server-data.ts';
import type { Run, Workflow } from '../workflows/workflow-types.ts';
import { WorkflowFlow } from '../workflows/WorkflowFlow.tsx';
import { WorkflowToggle } from '../workflows/WorkflowToggle.tsx';

export function WorkflowPage() {
  const texts = useTexts();
  const { workflowId = '' } = useParams();
  const path = `/workflows/${encodeURIComponent(workflowId)}`;
  const [loadedWorkflow, setWorkflow] = useServerData<Workflow>(path);
  const [loadedRuns] = useServerData<Run[]>(`${path}/runs`);
  const [loadedCatalogue] = useServerData<Catalogue>('/about.json');
  const [now] = useState(() => Date.now());

  const catalogue = loadedCatalogue.status === 'loaded' ? loadedCatalogue.data : undefined;
  const workflow = loadedWorkflow.status === 'loaded' ? loadedWorkflow.data : undefined;

  const backLink = (
    <Link to="/workflows" className="back-link">
      <ArrowLeft size={16} aria-hidden="true" />
      {texts.workflowPage.backToList}
    </Link>
  );

  const status = loadedWorkflow.status === 'failed' ? loadedWorkflow.error?.statusCode : undefined;
  if (status === 404 || status === 400) {
    return (
      <div className="card empty-state">
        <span className="empty-state__icon" aria-hidden="true">
          <SearchX size={22} />
        </span>
        <PageTitle title={texts.workflowPage.notFoundTitle} />
        <p className="empty-state__text">{texts.workflowPage.notFound}</p>
        {backLink}
      </div>
    );
  }

  return (
    <>
      {backLink}
      <PageHeader
        title={workflow ? workflow.name : texts.workflowPage.title}
        description={
          workflow
            ? texts.workflows.created(formatDate(workflow.createdAt, texts.application.locale))
            : undefined
        }
        actions={
          workflow && (
            <WorkflowToggle
              workflow={workflow}
              onChange={(saved) => setWorkflow((current) => ({ ...current, ...saved }))}
            />
          )
        }
      />
      {loadedWorkflow.status === 'loading' && <Loading text={texts.workflows.loading} />}
      {loadedWorkflow.status === 'failed' && <LoadFailed error={loadedWorkflow.error} />}

      {loadedRuns.status === 'loaded' && loadedRuns.data.length > 0 && (
        <RunStats runs={loadedRuns.data} now={now} />
      )}
      {workflow?.definition && (
        <WorkflowFlow definition={workflow.definition} catalogue={catalogue} />
      )}

      <div className="section-title page-header__text">
        <h2>{texts.workflowPage.runsTitle}</h2>
        <p className="page-subtitle">{texts.workflowPage.runsDescription}</p>
      </div>
      {loadedRuns.status === 'loading' && <Loading text={texts.workflows.loading} />}
      {loadedRuns.status === 'failed' && <LoadFailed error={loadedRuns.error} />}
      {loadedRuns.status === 'loaded' && (
        <RunList
          runs={loadedRuns.data}
          definition={workflow?.definition}
          catalogue={catalogue}
          now={now}
        />
      )}
    </>
  );
}
