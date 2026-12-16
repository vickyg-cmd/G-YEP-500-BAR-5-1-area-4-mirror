import { GitBranch, Pencil, Play, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  listActions,
  listReactions,
  type Catalogue,
} from '../catalogue/catalogue.ts';
import { useTexts } from '../translations/use-texts.ts';
import { FlowGraph } from '../workflows/FlowGraph.tsx';
import { draftFlow } from './draft-flow.ts';
import { describeKeyPath } from './key-path-label.ts';
import type { WizardStep } from './wizard-steps.ts';
import type { DraftNode, WorkflowDraft } from './workflow-draft.ts';

interface ReviewStepProps {
  draft: WorkflowDraft;
  catalogue: Catalogue;
  onEdit: (step: WizardStep) => void;
}

export function ReviewStep({ draft, catalogue, onEdit }: ReviewStepProps) {
  const texts = useTexts();
  const condition = draft.condition;
  return (
    <div className="review">
      <div className="card review__name">
        <span className="review__label">{texts.builderPage.name}</span>
        <span className={draft.name === '' ? 'review__missing' : 'review__value'}>
          {draft.name === '' ? texts.builderPage.notFilled : draft.name}
        </span>
      </div>

      <div className="canvas review__graph" inert>
        <FlowGraph
          flow={draftFlow(draft, texts)}
          onSelect={() => undefined}
          thenLabel={texts.workflowPage.ifTrue}
          elseLabel={texts.workflowPage.otherwise}
        />
      </div>

      <ol className="flow">
        <FlowItem
          icon={<Zap size={16} />}
          title={texts.builderPage.trigger}
          onEdit={() => onEdit('trigger')}
        >
          <NodeSummary node={draft.trigger} catalogue={catalogue} />
        </FlowItem>

        <FlowItem
          icon={<Play size={16} />}
          title={texts.builderPage.steps}
          onEdit={() => onEdit('steps')}
        >
          <NodeListSummary nodes={draft.steps} catalogue={catalogue} />
        </FlowItem>

        {condition && (
          <FlowItem
            icon={<GitBranch size={16} />}
            title={texts.builderPage.condition}
            onEdit={() => onEdit('condition')}
          >
            <p className="review__condition">
              {condition.left === ''
                ? texts.builderPage.notFilled
                : texts.builderPage.conditionSentence(
                    describeValue(condition.left, texts),
                    texts.builderPage[condition.operator],
                    condition.right,
                  )}
            </p>
            <div className="review__branches">
              <div>
                <h4>{texts.builderPage.thenReactions}</h4>
                <NodeListSummary nodes={condition.thenReactions} catalogue={catalogue} />
              </div>
              <div>
                <h4>{texts.builderPage.elseReactions}</h4>
                <NodeListSummary nodes={condition.elseReactions} catalogue={catalogue} />
              </div>
            </div>
          </FlowItem>
        )}
      </ol>
    </div>
  );
}

function FlowItem({
  icon,
  title,
  onEdit,
  children,
}: {
  icon: ReactNode;
  title: string;
  onEdit: () => void;
  children: ReactNode;
}) {
  const texts = useTexts();
  return (
    <li className="flow__item">
      <span className="flow__icon" aria-hidden="true">
        {icon}
      </span>
      <div className="card flow__card">
        <div className="flow__header">
          <h3>{title}</h3>
          <button
            type="button"
            className="button button--ghost button--small"
            aria-label={texts.builderPage.editPart(title)}
            onClick={onEdit}
          >
            <Pencil size={14} aria-hidden="true" />
            {texts.builderPage.edit}
          </button>
        </div>
        {children}
      </div>
    </li>
  );
}

function NodeListSummary({ nodes, catalogue }: { nodes: DraftNode[]; catalogue: Catalogue }) {
  const texts = useTexts();
  if (nodes.length === 0) {
    return <p className="review__missing">{texts.builderPage.noReactionYet}</p>;
  }
  return (
    <ol className="review__nodes">
      {nodes.map((node) => (
        <li key={node.id}>
          <NodeSummary node={node} catalogue={catalogue} />
        </li>
      ))}
    </ol>
  );
}

function NodeSummary({ node, catalogue }: { node: DraftNode; catalogue: Catalogue }) {
  const texts = useTexts();
  const choice = [...listActions(catalogue), ...listReactions(catalogue)].find(
    (candidate) => candidate.nodeType.id === node.type,
  );
  if (!choice) {
    return <p className="review__missing">{texts.builderPage.notChosen}</p>;
  }
  const filledParameters = Object.entries(node.params).filter(([, value]) => value !== '');
  return (
    <div className="review__node">
      <p className="review__node-title">
        <span className="review__service">{choice.serviceName}</span>
        {choice.nodeType.description}
      </p>
      {filledParameters.length > 0 && (
        <dl className="review__parameters">
          {filledParameters.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                <TextWithValues text={value} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

const PLACEHOLDER = /\{\{\s*([\w.]+)\s*\}\}/g;

function TextWithValues({ text }: { text: string }) {
  const texts = useTexts();
  const parts = text.split(PLACEHOLDER);
  return (
    <>
      {parts.map((part, index) => {
        const isKeyPath = index % 2 === 1;
        if (!isKeyPath) {
          return part;
        }
        return (
          <span key={`${part}-${index}`} className="value-token" title={`{{ ${part} }}`}>
            {describeKeyPath(part, texts).name}
          </span>
        );
      })}
    </>
  );
}

function describeValue(keyPath: string, texts: ReturnType<typeof useTexts>): string {
  const { name, source } = describeKeyPath(keyPath, texts);
  return `${name} (${source})`;
}
