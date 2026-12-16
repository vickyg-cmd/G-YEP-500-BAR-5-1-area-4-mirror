import { LoaderCircle } from 'lucide-react';

export function Loading({ text }: { text: string }) {
  return (
    <div className="loading-state">
      <p className="loading">
        <LoaderCircle className="spinner" size={16} aria-hidden="true" />
        {text}
      </p>
      {[0, 1, 2].map((row) => (
        <div key={row} className="card skeleton" aria-hidden="true">
          <span className="skeleton__circle" />
          <span className="skeleton__lines">
            <span />
            <span />
          </span>
        </div>
      ))}
    </div>
  );
}
