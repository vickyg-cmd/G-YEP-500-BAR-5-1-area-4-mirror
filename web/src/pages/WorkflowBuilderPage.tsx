import { WorkflowBuilderForm } from '../builder/WorkflowBuilderForm.tsx';
import type { Catalogue } from '../catalogue/catalogue.ts';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Dialog } from '../components/Dialog.tsx';
import { Loading } from '../components/Loading.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { useTexts } from '../translations/use-texts.ts';
import { LoadFailed } from '../workflows/LoadFailed.tsx';
import { useServerData } from '../workflows/use-server-data.ts';

export function WorkflowBuilderPage() {
  const texts = useTexts();
  const navigate = useNavigate();
  const [loadedCatalogue] = useServerData<Catalogue>('/about.json');
  const [hasChanges, setHasChanges] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  return (
    <>
      <Link
        to="/workflows"
        className="back-link"
        onClick={(event) => {
          if (hasChanges) {
            event.preventDefault();
            setIsLeaving(true);
          }
        }}
      >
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
        <WorkflowBuilderForm catalogue={loadedCatalogue.data} onDraftChange={setHasChanges} />
      )}
      <Dialog
        isOpen={isLeaving}
        onClose={() => setIsLeaving(false)}
        title={texts.builderPage.leaveTitle}
      >
        <p>{texts.builderPage.leaveText}</p>
        <div className="dialog__actions">
          <button
            type="button"
            className="button button--secondary"
            onClick={() => void navigate('/workflows')}
          >
            {texts.builderPage.leave}
          </button>
          <button
            type="button"
            className="button button--primary"
            onClick={() => setIsLeaving(false)}
          >
            {texts.builderPage.keepEditing}
          </button>
        </div>
      </Dialog>
    </>
  );
}
