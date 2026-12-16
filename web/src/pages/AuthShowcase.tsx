import { Split } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { ServiceIcon } from '../components/ServiceIcon.tsx';
import { useTexts } from '../translations/use-texts.ts';

export function AuthShowcase() {
  const texts = useTexts();
  const showcase = texts.authShowcase;
  return (
    <figure className="showcase">
      <ol className="showcase__steps">
        <Step order={0} icon={<ServiceIcon service="github" />} kind="GitHub" label={showcase.trigger} />
        <Step
          order={1}
          icon={
            <span className="service-icon" aria-hidden="true">
              <Split size={20} />
            </span>
          }
          kind={showcase.check}
          label={showcase.condition}
        />
        <Step order={2} icon={<ServiceIcon service="todoist" />} kind="Todoist" label={showcase.reaction}>
          <span className="badge badge--success showcase__done">{showcase.done}</span>
        </Step>
      </ol>
      <figcaption className="showcase__caption">{showcase.caption}</figcaption>
    </figure>
  );
}

function Step({
  order,
  icon,
  kind,
  label,
  children,
}: {
  order: number;
  icon: ReactNode;
  kind: string;
  label: string;
  children?: ReactNode;
}) {
  return (
    <li className="showcase__step" style={{ '--step': order } as CSSProperties}>
      <span className="showcase__node">
        {icon}
        <span className="flow-node__text">
          <span className="flow-node__kind">{kind}</span>
          <span className="flow-node__label">{label}</span>
        </span>
        {children}
      </span>
    </li>
  );
}
