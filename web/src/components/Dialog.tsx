import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useTexts } from '../translations/use-texts.ts';

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  placement?: 'center' | 'side';
  children: ReactNode;
}

export function Dialog({ isOpen, onClose, title, placement = 'center', children }: DialogProps) {
  const texts = useTexts();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (isOpen && !dialog.open) {
      dialog.showModal();
    }
    if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      className={`dialog dialog--${placement}`}
      aria-labelledby={titleId}
      closedby="any"
      onClose={onClose}
    >
      {isOpen && (
        <div className="dialog__body">
          <div className="dialog__header">
            <h2 id={titleId}>{title}</h2>
            <button
              type="button"
              className="icon-button"
              onClick={onClose}
              aria-label={texts.dialog.close}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
