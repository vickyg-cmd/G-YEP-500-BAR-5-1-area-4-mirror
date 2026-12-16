import { LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { callServer } from '../api/api-client.ts';
import { useSession } from '../session/session-context.ts';
import { useTexts } from '../translations/use-texts.ts';

interface CurrentUser {
  id: string;
  email: string;
}

/** Who is logged in, and the way out, at the bottom of the sidebar. */
export function SidebarAccount({ onLogOut }: { onLogOut: () => void }) {
  const texts = useTexts();
  const { session } = useSession();
  const [email, setEmail] = useState('');
  const sessionToken = session?.token;

  useEffect(() => {
    callServer<CurrentUser>('/auth/me', { sessionToken })
      .then((user) => setEmail(user.email))
      .catch(() => setEmail(''));
  }, [sessionToken]);

  return (
    <>
      {email && (
        <p className="sidebar__email" title={email}>
          <span className="visually-hidden">{texts.navigation.signedInAs} </span>
          {email}
        </p>
      )}
      <button type="button" className="button button--secondary button--wide" onClick={onLogOut}>
        <LogOut size={16} aria-hidden="true" />
        {texts.navigation.logout}
      </button>
    </>
  );
}
