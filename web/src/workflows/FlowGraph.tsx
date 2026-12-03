import { Split } from 'lucide-react';
import type { ReactNode } from 'react';
import { ServiceIcon } from '../components/ServiceIcon.tsx';

export interface FlowNode {
  id: string;
  /** Missing for the condition. */
  service?: string;
  kind: string;
  label: string;
  status?: { tone: 'success' | 'danger' | 'neutral'; text: string };
}

export interface Flow {
  trigger: FlowNode;
  steps: FlowNode[];
  condition?: { node: FlowNode; then: FlowNode[]; otherwise: FlowNode[] };
}

interface FlowGraphProps {
  flow: Flow;
  selectedId?: string;
  onSelect: (id: string) => void;
  thenLabel: string;
  elseLabel: string;
  /** What follows the last step of a column: the "add" button of the editor. */
  after?: ReactNode;
}

/** A workflow drawn from top to bottom. The two branches never join again. */
export function FlowGraph({ flow, selectedId, onSelect, thenLabel, elseLabel, after }: FlowGraphProps) {
  function column(nodes: FlowNode[], withAfter: boolean) {
    return (
      <ol className="flow-graph__column">
        {nodes.map((node) => (
          <li key={node.id}>
            <button
              type="button"
              className="flow-node"
              aria-pressed={node.id === selectedId}
              onClick={() => onSelect(node.id)}
            >
              {node.service ? (
                <ServiceIcon service={node.service} />
              ) : (
                <span className="service-icon" aria-hidden="true">
                  <Split size={20} />
                </span>
              )}
              <span className="flow-node__text">
                <span className="flow-node__kind">{node.kind}</span>
                <span className="flow-node__label">{node.label}</span>
                {node.status && (
                  <span className={`badge badge--${node.status.tone}`}>{node.status.text}</span>
                )}
              </span>
            </button>
          </li>
        ))}
        {withAfter && after && <li>{after}</li>}
      </ol>
    );
  }

  const { condition } = flow;
  const main = [flow.trigger, ...flow.steps, ...(condition ? [condition.node] : [])];
  return (
    <div className="flow-graph">
      {column(main, !condition)}
      {condition && (
        <div className="flow-graph__branches">
          <div>
            <span className="badge badge--success">{thenLabel}</span>
            {column(condition.then, true)}
          </div>
          <div>
            <span className="badge badge--danger">{elseLabel}</span>
            {column(condition.otherwise, true)}
          </div>
        </div>
      )}
    </div>
  );
}
