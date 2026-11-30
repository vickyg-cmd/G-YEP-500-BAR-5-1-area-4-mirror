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
        <li key={message}>{message}</li>
      ))}
    </ul>
  );
}
