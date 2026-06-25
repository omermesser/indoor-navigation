import { useEffect, useRef, type MouseEvent, type SyntheticEvent } from "react";
import { ActionButton } from "./ActionButton";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  /** Label shown on the confirm button while the action is running. */
  busyLabel?: string;
  busy?: boolean;
  /** Inline error shown when the action fails; the dialog stays open. */
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export const ConfirmDialog = ({
  open,
  title,
  message,
  confirmLabel,
  busyLabel,
  busy,
  error,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Drive the native dialog from the `open` prop so it gets the platform's
  // focus-trap, top-layer stacking, and Esc handling for free.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  // Esc fires the dialog's `cancel` event; route it through onCancel (unless busy).
  const handleCancelEvent = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    if (!busy) onCancel();
  };

  // A click whose target is the dialog itself (not its content) is a backdrop click.
  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current && !busy) onCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancelEvent}
      onClick={handleBackdropClick}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/40"
    >
      {/* Inner wrapper carries the padding so only true backdrop clicks dismiss. */}
      <div className="p-5">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">
          {title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{message}</p>
        {error ? (
          <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        ) : null}
        <div className="mt-5 flex justify-end gap-2">
          <ActionButton
            variant="ghost"
            size="sm"
            onClick={onCancel}
            disabled={busy}
            autoFocus
          >
            Cancel
          </ActionButton>
          <ActionButton
            variant="danger"
            size="sm"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? (busyLabel ?? `${confirmLabel}…`) : confirmLabel}
          </ActionButton>
        </div>
      </div>
    </dialog>
  );
};
