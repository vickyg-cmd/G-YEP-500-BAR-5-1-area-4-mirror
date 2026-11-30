import { WorkflowBuilderForm } from '../builder/WorkflowBuilderForm.tsx';
import type { Catalogue } from '../catalogue/catalogue.ts';
import { PageTitle } from '../components/PageTitle.tsx';
import { useTexts } from '../translations/use-texts.ts';
import { LoadFailed } from '../workflows/LoadFailed.tsx';
import { useServerData } from '../workflows/use-server-data.ts';

export function WorkflowBuilderPage() {
  const texts = useTexts();
  const [loadedCatalogue] = useServerData<Catalogue>('/about.json');
  return (
    <>
      <PageTitle title={texts.builderPage.title} />
      {loadedCatalogue.status === 'loading' && <p>{texts.workflows.loading}</p>}
      {loadedCatalogue.status === 'failed' && (
        <LoadFailed error={loadedCatalogue.error} />
      )}
      {loadedCatalogue.status === 'loaded' && (
        <WorkflowBuilderForm catalogue={loadedCatalogue.data} />
      )}
    </>
  );
}
