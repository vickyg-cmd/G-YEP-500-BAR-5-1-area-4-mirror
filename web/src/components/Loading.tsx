import { LoaderCircle } from 'lucide-react';

export function Loading({ text }: { text: string }) {
  return (
    <p className="loading">
      <LoaderCircle className="spinner" size={16} aria-hidden="true" />
      {text}
    </p>
  );
}
