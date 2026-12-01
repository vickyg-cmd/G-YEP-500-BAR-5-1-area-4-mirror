import { WorkflowBuilderForm } from '../builder/WorkflowBuilderForm.tsx';
import type { Catalogue } from '../catalogue/catalogue.ts';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import { Loading } from '../components/Loading.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { useTexts } from '../translations/use-texts.ts';
import { LoadFailed } from '../workflows/LoadFailed.tsx';
import { useServerData } from '../workflows/use-server-data.ts';

export function WorkflowBuilderPage() {
  const texts = useTexts();
  const [loadedCatalogue] = useServerData<Catalogue>('/about.json');
  return (
    <>
      <Link to="/workflows" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        {texts.workflowPage.backToList}
      </Link>
      <PageHeader title={texts.builderPage.title} />
      {loadedCatalogue.status === 'loading' && (
        <Loading text={texts.workflows.loading} />
      )}
      {loadedCatalogue.status === 'failed' && (
        <LoadFailed error={loadedCatalogue.error} />
      )}
      {loadedCatalogue.status === 'loaded' && (
        <WorkflowBuilderForm catalogue={loadedCatalogue.data} />
      )}
    </>
  );
}
