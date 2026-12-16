import { ArrowLeft, SearchX } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Loading } from '../components/Loading.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { useTexts } from '../translations/use-texts.ts';
import { LoadFailed } from '../workflows/LoadFailed.tsx';
import { RunList } from '../workflows/RunList.tsx';
import { RunStats } from '../workflows/RunStats.tsx';
import { useServerData } from '../workflows/use-server-data.ts';
import type { Run, Workflow } from '../workflows/workflow-types.ts';
import { WorkflowToggle } from '../workflows/WorkflowToggle.tsx';
import { PageTitle } from '../components/PageTitle.tsx';

/** One workflow: its state, and what each of its runs received and produced. */
export function WorkflowPage() {
  const texts = useTexts();
  const { workflowId = '' } = useParams();
  const path = `/workflows/${encodeURIComponent(workflowId)}`;
  const [loadedWorkflow, setWorkflow] = useServerData<Workflow>(path);
  const [loadedRuns] = useServerData<Run[]>(`${path}/runs`);
  const [now] = useState(() => Date.now());

  const backLink = (
    <Link to="/workflows" className="back-link">
      <ArrowLeft size={16} aria-hidden="true" />
      {texts.workflowPage.backToList}
    </Link>
  );

  // The server answers 404 for a workflow of another user, as for one that
  // does not exist (research 05), and 400 for an id that is not a UUID.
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
        title={loadedWorkflow.status === 'loaded' ? loadedWorkflow.data.name : texts.workflowPage.title}
        actions={
          loadedWorkflow.status === 'loaded' && (
            <>
              {/* The page's <h1> already names the workflow. */}
              <WorkflowToggle
                workflow={loadedWorkflow.data}
                onChange={(saved) => setWorkflow((current) => ({ ...current, ...saved }))}
              />
            </>
          )
        }
      />
      {loadedWorkflow.status === 'loading' && <Loading text={texts.workflows.loading} />}
      {loadedWorkflow.status === 'failed' && <LoadFailed error={loadedWorkflow.error} />}

      {loadedRuns.status === 'loaded' && loadedRuns.data.length > 0 && (
        <RunStats runs={loadedRuns.data} now={now} />
      )}

      <div className="section-title page-header__text">
        <h2>{texts.workflowPage.runsTitle}</h2>
        <p className="page-subtitle">{texts.workflowPage.runsDescription}</p>
      </div>
      {loadedRuns.status === 'loading' && <Loading text={texts.workflows.loading} />}
      {loadedRuns.status === 'failed' && <LoadFailed error={loadedRuns.error} />}
      {loadedRuns.status === 'loaded' && <RunList
          runs={loadedRuns.data}
          definition={loadedWorkflow.status === 'loaded' ? loadedWorkflow.data.definition : undefined}
          now={now}
        />}
    </>
  );
}
