import { CircleCheck } from 'lucide-react';
import { useCallback, useState, type ReactNode } from 'react';
import { ToastContext } from './toast-context.ts';

const TOAST_DURATION_IN_MILLISECONDS = 4000;

interface Toast {
  id: number;
  text: string;
}

let nextToastId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((text: string) => {
    nextToastId += 1;
    const id = nextToastId;
    setToasts((shown) => [...shown.slice(-2), { id, text }]);
    window.setTimeout(() => {
      setToasts((shown) => shown.filter((toast) => toast.id !== id));
    }, TOAST_DURATION_IN_MILLISECONDS);
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <output className="toasts" aria-live="polite">
        {toasts.map((toast) => (
          <p key={toast.id} className="toast">
            <CircleCheck size={18} aria-hidden="true" />
            {toast.text}
          </p>
        ))}
      </output>
    </ToastContext.Provider>
  );
}
