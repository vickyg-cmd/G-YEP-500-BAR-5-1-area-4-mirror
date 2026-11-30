import { Plus } from 'lucide-react';
import { useTexts } from '../translations/use-texts.ts';
import { describeKeyPath } from './key-path-label.ts';
import { toPlaceholder } from './workflow-draft.ts';

export function KeyList({
  title,
  keyPaths,
  emptyText,
  onPick,
}: {
  title: string;
  keyPaths: string[];
  emptyText?: string;
  onPick?: (keyPath: string) => void;
}) {
  if (keyPaths.length === 0) {
    return emptyText ? (
      <div className="key-list">
        <p className="key-list__title">{emptyText}</p>
      </div>
    ) : null;
  }
  return (
    <div className="key-list">
      <p className="key-list__title">{title}</p>
      <ul>
        {keyPaths.map((keyPath) => (
          <li key={keyPath}>
            {onPick ? (
              <button
                type="button"
                className="key-chip key-chip--button"
                onClick={() => onPick(keyPath)}
              >
                <Plus className="key-chip__add" size={14} aria-hidden="true" />
                <KeyChipContent keyPath={keyPath} />
              </button>
            ) : (
              <span className="key-chip">
                <KeyChipContent keyPath={keyPath} />
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function KeyChipContent({ keyPath }: { keyPath: string }) {
  const texts = useTexts();
  const { name, source } = describeKeyPath(keyPath, texts);
  return (
    <>
      <span className="key-chip__name">
        {name} <span className="key-chip__source">{source}</span>
      </span>
      <code>{toPlaceholder(keyPath)}</code>
    </>
  );
}
