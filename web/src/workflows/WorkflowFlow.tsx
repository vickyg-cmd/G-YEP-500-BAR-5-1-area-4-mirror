import { ArrowRight, Split } from 'lucide-react';
import { toReadableName } from '../builder/key-path-label.ts';
import { splitKeyPath } from '../builder/workflow-draft.ts';
import type { Catalogue } from '../catalogue/catalogue.ts';
import { useTexts } from '../translations/use-texts.ts';
import { lookOfType } from './node-look.ts';
import type { WorkflowDefinition, WorkflowNode } from './workflow-types.ts';

interface WorkflowFlowProps {
  definition: WorkflowDefinition;
  catalogue: Catalogue | undefined;
}

export function WorkflowFlow({ definition, catalogue }: WorkflowFlowProps) {
  const texts = useTexts().workflowPage;
  const condition = definition.condition;
  return (
    <section className="card flow-map" aria-labelledby="flow-title">
      <h2 id="flow-title" className="panel-title">
        {texts.flowTitle}
      </h2>
      <ol className="flow-map__track">
        <li className="flow-map__stage">
          <span className="flow-map__label">{texts.when}</span>
          <FlowNode node={definition.trigger} catalogue={catalogue} isTrigger />
        </li>
        {definition.steps.length > 0 && (
          <li className="flow-map__stage">
            <span className="flow-map__label">{texts.then}</span>
            <div className="flow-map__nodes">
              {definition.steps.map((node) => (
                <FlowNode key={node.id} node={node} catalogue={catalogue} />
              ))}
            </div>
          </li>
        )}
        {condition && (
          <li className="flow-map__stage flow-map__stage--condition">
            <span className="flow-map__label">{texts.onlyIf}</span>
            <div className="flow-map__condition">
              <Split size={18} aria-hidden="true" />
              {texts.conditionSentence(
                toReadableName(splitKeyPath(condition.left).key),
                texts.operators[condition.operator],
                condition.right,
              )}
            </div>
            <div className="flow-map__branches">
              <Branch title={texts.ifTrue} nodes={condition.then} catalogue={catalogue} />
              <Branch title={texts.otherwise} nodes={condition.else} catalogue={catalogue} />
            </div>
          </li>
        )}
      </ol>
    </section>
  );
}

function Branch({
  title,
  nodes,
  catalogue,
}: {
  title: string;
  nodes: WorkflowNode[];
  catalogue: Catalogue | undefined;
}) {
  const texts = useTexts().workflowPage;
  return (
    <div className="flow-map__branch">
      <span className="flow-map__branch-title">{title}</span>
      {nodes.length === 0 ? (
        <span className="flow-map__nothing">{texts.nothingToDo}</span>
      ) : (
        nodes.map((node) => <FlowNode key={node.id} node={node} catalogue={catalogue} />)
      )}
    </div>
  );
}

function FlowNode({
  node,
  catalogue,
  isTrigger = false,
}: {
  node: WorkflowNode;
  catalogue: Catalogue | undefined;
  isTrigger?: boolean;
}) {
  const { Icon, serviceName, description } = lookOfType(node.type, catalogue);
  return (
    <div className={`flow-node ${isTrigger ? 'flow-node--trigger' : ''}`}>
      <span className="flow-node__icon" aria-hidden="true">
        <Icon size={20} />
      </span>
      <span className="flow-node__text">
        {serviceName && <span className="flow-node__service">{serviceName}</span>}
        <span className="flow-node__title">{description ?? node.type}</span>
      </span>
      <ArrowRight className="flow-node__arrow" size={16} aria-hidden="true" />
    </div>
  );
}
