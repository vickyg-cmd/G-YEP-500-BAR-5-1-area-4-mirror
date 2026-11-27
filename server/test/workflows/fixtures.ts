import type {
  NodeCatalogue,
  NodeTypeDescription,
} from '../../src/workflows/definition/workflow-definition.js';

/** A small catalogue standing in for the registry of #61. */
export const catalogue: NodeCatalogue = new Map<string, NodeTypeDescription>([
  [
    'gmail.new_mail',
    {
      kind: 'trigger',
      parameters: { label: { required: false } },
      publishes: ['subject', 'sender', 'body'],
    },
  ],
  [
    'discord.send',
    {
      kind: 'reaction',
      parameters: { channel: { required: true }, message: { required: true } },
      publishes: ['message_id'],
    },
  ],
  [
    'drive.store',
    {
      kind: 'reaction',
      parameters: { name: { required: true }, content: { required: false } },
      publishes: ['file_id', 'link'],
    },
  ],
  [
    'log.write',
    {
      kind: 'reaction',
      parameters: { line: { required: true } },
      publishes: [],
    },
  ],
]);

export const trigger = { id: 'trigger', type: 'gmail.new_mail', params: {} };

export function send(id: string, message = 'hello') {
  return { id, type: 'discord.send', params: { channel: 'general', message } };
}

export function store(id: string, name = 'file.txt') {
  return { id, type: 'drive.store', params: { name } };
}

/** A complete workflow from the demo: store the mail, post its link, then branch on the subject. */
export function demoWorkflow() {
  return {
    trigger,
    steps: [
      store('save_mail', '{{ trigger.subject }}.txt'),
      send(
        'announce',
        'New mail from {{ trigger.sender }}: {{ save_mail.link }}',
      ),
    ],
    condition: {
      left: 'trigger.subject',
      operator: 'contains',
      right: 'invoice',
      then: [send('to_accounting', 'Invoice stored: {{ save_mail.link }}')],
      else: [send('to_me', 'Not an invoice: {{ trigger.subject }}')],
    },
  };
}
