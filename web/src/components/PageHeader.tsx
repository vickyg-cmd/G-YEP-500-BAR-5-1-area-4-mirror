import type { ReactNode } from 'react';
import { PageTitle } from './PageTitle.tsx';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="page-header">
      <div className="page-header__text">
        <PageTitle title={title} />
        {description && <p className="page-subtitle">{description}</p>}
      </div>
      {actions}
    </div>
  );
}
