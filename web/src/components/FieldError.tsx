import { CircleAlert } from 'lucide-react';

export function FieldError({ id, message }: { id?: string; message: string }) {
  return (
    <span id={id} className="field__error">
      <CircleAlert size={14} aria-hidden="true" />
      {message}
    </span>
  );
}
