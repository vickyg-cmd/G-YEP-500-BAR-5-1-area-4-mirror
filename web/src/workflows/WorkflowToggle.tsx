import { Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '../components/toast-context.ts';
import { useServer } from '../session/use-server.ts';
import { useTexts } from '../translations/use-texts.ts';
import type { WorkflowSummary } from './workflow-types.ts';

interface WorkflowToggleProps {
  workflow: WorkflowSummary;
  /**
   * The id of the element that names the workflow, read with the button, so
   * "Disable" in a list says which workflow. Not needed when the page's title
   * is the workflow's name.
   */
  nameId?: string;
  onChange: (workflow: WorkflowSummary) => void;
  /** Drawn as a switch: the knob's side shows the state, the words stay for screen readers. */
  asSwitch?: boolean;
}

/**
 * The state of a workflow, in words (not only a colour, WCAG 1.4.1), and the
 * button that changes it. The page shows the new state only once the server
 * has saved it.
 */
export function WorkflowToggle({ workflow, nameId, onChange, asSwitch = false }: WorkflowToggleProps) {
  const texts = useTexts();
  const callWithSession = useServer();
  const showToast = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  async function toggle() {
    setIsSaving(true);
    setHasFailed(false);
    try {
      const saved = await callWithSession<WorkflowSummary>(
        `/workflows/${workflow.id}`,
        { method: 'PATCH', body: { enabled: !workflow.enabled } },
      );
      onChange(saved);
      showToast(
        saved.enabled
          ? texts.workflows.nowEnabled(saved.name)
          : texts.workflows.nowDisabled(saved.name),
      );
    } catch {
      setHasFailed(true);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <span className={asSwitch ? 'toggle toggle--switch' : 'toggle'}>
      <span
        className={
          asSwitch
            ? 'visually-hidden'
            : `badge badge--dot ${workflow.enabled ? 'badge--success' : 'badge--neutral'}`
        }
      >
        {workflow.enabled ? texts.workflows.enabled : texts.workflows.disabled}
      </span>{' '}
      <button
        type="button"
        className={
          asSwitch
            ? `switch ${workflow.enabled ? 'switch--on' : ''}`
            : 'button button--secondary button--small'
        }
        onClick={() => void toggle()}
        disabled={isSaving}
        aria-describedby={nameId}
      >
        {!asSwitch &&
          (workflow.enabled ? (
            <Pause size={14} aria-hidden="true" />
          ) : (
            <Play size={14} aria-hidden="true" />
          ))}
        <span className={asSwitch ? 'visually-hidden' : undefined}>
          {workflow.enabled ? texts.workflows.disable : texts.workflows.enable}
        </span>
      </button>
      {hasFailed && (
        <span role="alert" className="toggle__error">
          {texts.workflows.saveFailed}
        </span>
      )}
    </span>
  );
}
