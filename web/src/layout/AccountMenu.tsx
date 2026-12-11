import { ChevronDown, LayoutList, LogOut, Plus, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { callServer } from '../api/api-client.ts';
import { useSession } from '../session/session-context.ts';
import { useTexts } from '../translations/use-texts.ts';

const MENU_ID = 'account-menu';

interface CurrentUser {
  id: string;
  email: string;
}

export function AccountMenu({ onLogOut }: { onLogOut: () => void }) {
  const texts = useTexts();
  const { session } = useSession();
  const [email, setEmail] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const sessionToken = session?.token;

  useEffect(() => {
    callServer<CurrentUser>('/auth/me', { sessionToken })
      .then((user) => setEmail(user.email))
      .catch(() => setEmail(''));
  }, [sessionToken]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    function closeOnOutsideClick(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div className="account" ref={container}>
      <button
        ref={trigger}
        type="button"
        className="account__trigger"
        aria-label={texts.navigation.account}
        aria-expanded={isOpen}
        aria-controls={MENU_ID}
        onClick={() => setIsOpen(!isOpen)}
      >
        <Avatar email={email} />
        <span className="account__email" aria-hidden="true">
          {email}
        </span>
        <ChevronDown className="account__chevron" size={16} aria-hidden="true" />
      </button>
      {isOpen && (
        <div id={MENU_ID} className="account-menu">
          <div className="account-menu__header">
            <Avatar email={email} isLarge />
            <div className="account-menu__who">
              <span className="account-menu__label">{texts.navigation.signedInAs}</span>
              <span className="account-menu__email">{email}</span>
            </div>
          </div>
          <ul className="account-menu__items">
            <li>
              <Link
                to="/workflows"
                className="account-menu__item"
                onClick={() => setIsOpen(false)}
              >
                <LayoutList size={16} aria-hidden="true" />
                {texts.navigation.workflows}
              </Link>
            </li>
            <li>
              <Link
                to="/workflows/new"
                className="account-menu__item"
                onClick={() => setIsOpen(false)}
              >
                <Plus size={16} aria-hidden="true" />
                {texts.workflowsPage.createWorkflow}
              </Link>
            </li>
            <li>
              <Link
                to="/my-data"
                className="account-menu__item"
                onClick={() => setIsOpen(false)}
              >
                <UserRound size={16} aria-hidden="true" />
                {texts.navigation.myData}
              </Link>
            </li>
            <li className="account-menu__separator">
              <button
                type="button"
                className="account-menu__item account-menu__item--danger"
                onClick={() => {
                  setIsOpen(false);
                  onLogOut();
                }}
              >
                <LogOut size={16} aria-hidden="true" />
                {texts.navigation.logout}
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}

function Avatar({ email, isLarge = false }: { email: string; isLarge?: boolean }) {
  return (
    <span className={`avatar ${isLarge ? 'avatar--large' : ''}`} aria-hidden="true">
      {email.charAt(0).toUpperCase()}
    </span>
  );
}
