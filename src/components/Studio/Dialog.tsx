import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface DialogProps {
  title: string;
  children: ReactNode;
  busy?: boolean;
  onClose: () => void;
}

export function Dialog({ title, children, busy, onClose }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute('open', '');
    return () => dialog.close?.();
  }, []);
  return createPortal(
    <dialog
      className="studio-dialog pastel-scroll"
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (!busy && e.target === e.currentTarget) onClose();
      }}
    >
      <div className="studio-ui">
        <div className="studio-heading">
          <h2>{title}</h2>
          <button aria-label="关闭" disabled={busy} onClick={onClose}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>,
    document.body
  );
}

export function Confirm({
  title,
  children,
  action,
  onClose,
  onConfirm,
}: DialogProps & {
  action: string;
  onConfirm: () => void;
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{children}</p>
      <div className="studio-dialog-actions">
        <button onClick={onClose}>取消</button>
        <button className="studio-danger" onClick={onConfirm}>
          {action}
        </button>
      </div>
    </Dialog>
  );
}
