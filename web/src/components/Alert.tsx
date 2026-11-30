import { CircleAlert, Info } from 'lucide-react';
import type { ReactNode } from 'react';

interface AlertProps {
  tone: 'danger' | 'info';
  isAnnounced?: boolean;
  children: ReactNode;
}

export function Alert({ tone, isAnnounced = false, children }: AlertProps) {
  const Icon = tone === 'danger' ? CircleAlert : Info;
  return (
    <div className={`alert alert--${tone}`} role={isAnnounced ? 'alert' : undefined}>
      <Icon size={18} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
