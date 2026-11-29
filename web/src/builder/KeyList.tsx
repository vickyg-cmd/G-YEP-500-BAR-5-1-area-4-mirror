import { toPlaceholder } from './workflow-draft.ts';

export function KeyList({
  title,
  keyPaths,
  emptyText,
}: {
  title: string;
  keyPaths: string[];
  emptyText?: string;
}) {
  if (keyPaths.length === 0) {
    return emptyText ? <p>{emptyText}</p> : null;
  }
  return (
    <div>
      <p>{title}</p>
      <ul>
        {keyPaths.map((keyPath) => (
          <li key={keyPath}>
            <code>{toPlaceholder(keyPath)}</code>
          </li>
        ))}
      </ul>
    </div>
  );
}
