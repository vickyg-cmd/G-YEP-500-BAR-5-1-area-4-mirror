import { useTexts } from '../translations/use-texts.ts';
import { PageTitle } from './PageTitle.tsx';

export function WorkflowsPage() {
  const texts = useTexts();
  return <PageTitle title={texts.workflowsPage.title} />;
}
