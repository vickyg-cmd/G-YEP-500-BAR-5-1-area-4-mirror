import { CircleAlert } from 'lucide-react';

export function FieldMessages({
  id,
  messages,
}: {
  id: string;
  messages: string[];
}) {
  if (messages.length === 0) {
    return null;
  }
  return (
    <ul id={id}>
      {messages.map((message) => (
        <li key={message} className="field__error">
          <CircleAlert size={14} aria-hidden="true" />
          {message}
        </li>
      ))}
    </ul>
  );
}
