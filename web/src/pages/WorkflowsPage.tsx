import { Link } from 'react-router';
import { PageTitle } from '../components/PageTitle.tsx';
import { useTexts } from '../translations/use-texts.ts';

export function WorkflowsPage() {
  const texts = useTexts();
  return (
    <>
      <PageTitle title={texts.workflowsPage.title} />
      <Link to="/workflows/new">{texts.workflowsPage.createWorkflow}</Link>
    </>
  );
}
