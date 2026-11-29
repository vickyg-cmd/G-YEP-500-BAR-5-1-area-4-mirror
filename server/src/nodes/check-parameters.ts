import type { ErrorDetail } from '../errors/invalid-request.js';
import type {
  NodeDefinition,
  WorkflowDefinition,
} from '../workflows/definition/workflow-definition.js';
import type { NodeRegistry } from './node-registry.js';

// Checks the parameter values when a workflow is saved. It runs after
// validateWorkflow(), which has already checked the shape, the node types,
// the parameter names and the placeholders.
export function checkParameterValues(
  workflow: WorkflowDefinition,
  registry: NodeRegistry,
): ErrorDetail[] {
  return listNodes(workflow).flatMap(([path, node]) =>
    checkNode(path, node, registry),
  );
}

function listNodes(workflow: WorkflowDefinition): [string, NodeDefinition][] {
  const inList = (path: string, nodes: NodeDefinition[]) =>
    nodes.map((node, index): [string, NodeDefinition] => [
      `${path}[${index}]`,
      node,
    ]);
  return [
    ['trigger', workflow.trigger],
    ...inList('steps', workflow.steps),
    ...inList('condition.then', workflow.condition?.then ?? []),
    ...inList('condition.else', workflow.condition?.else ?? []),
  ];
}

function checkNode(
  path: string,
  node: NodeDefinition,
  registry: NodeRegistry,
): ErrorDetail[] {
  const nodeType = registry.findNodeType(node.type)!;
  const problems: ErrorDetail[] = [];
  const plainValues: Record<string, string> = {};

  for (const [name, value] of Object.entries(node.params)) {
    if (nodeType.parameters[name]?.required && value.trim() === '') {
      problems.push({
        path: `${path}.params.${name}`,
        message: 'required parameter is empty',
      });
    } else if (!value.includes('{{')) {
      plainValues[name] = value;
    }
  }

  for (const problem of nodeType.validateParameters(plainValues)) {
    problems.push({
      path: `${path}.params.${problem.parameter}`,
      message: problem.message,
    });
  }
  return problems;
}
