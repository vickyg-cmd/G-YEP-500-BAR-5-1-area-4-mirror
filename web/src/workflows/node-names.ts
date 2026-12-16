// "todoist.create_task" is the service "todoist" and the node "Create task".

export function serviceOf(type: string): string {
  return type.split('.')[0] ?? '';
}

export function serviceName(type: string): string {
  const id = serviceOf(type);
  return id === 'github' ? 'GitHub' : capitalise(id);
}

export function nodeName(type: string): string {
  return capitalise((type.split('.')[1] ?? type).replaceAll('_', ' '));
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
