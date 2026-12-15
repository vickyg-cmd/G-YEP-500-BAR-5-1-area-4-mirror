import { Split } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { ServiceIcon } from '../components/ServiceIcon.tsx';

export interface FlowNode {
  id: string;
  /** Missing for the condition. */
  service?: string;
  kind: string;
  label: string;
  status?: { tone: 'success' | 'danger' | 'neutral'; text: string };
  reached?: boolean;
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
  function column(nodes: FlowNode[], withAfter: boolean, firstOrder: number) {
    return (
      <ol className="flow-graph__column">
        {nodes.map((node, index) => (
          <li key={node.id} className={wireClass(node.reached)} style={orderStyle(firstOrder + index)}>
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
  const branchOrder = main.length;
  return (
    <div className="flow-graph">
      {column(main, !condition, 0)}
      {condition && (
        <div className="flow-graph__branches">
          <div className={wireClass(branchReached(condition.then))} style={orderStyle(branchOrder)}>
            <span className="badge badge--success">{thenLabel}</span>
            {column(condition.then, true, branchOrder)}
          </div>
          <div
            className={wireClass(branchReached(condition.otherwise))}
            style={orderStyle(branchOrder)}
          >
            <span className="badge badge--danger">{elseLabel}</span>
            {column(condition.otherwise, true, branchOrder)}
          </div>
        </div>
      )}
    </div>
  );
}

function branchReached(nodes: FlowNode[]): boolean | undefined {
  if (nodes.every((node) => node.reached === undefined)) {
    return undefined;
  }
  return nodes.some((node) => node.reached);
}

function wireClass(reached: boolean | undefined): string | undefined {
  if (reached === undefined) {
    return undefined;
  }
  return reached ? 'wire--reached' : 'wire--skipped';
}

function orderStyle(order: number): CSSProperties {
  return { '--order': order } as CSSProperties;
}
