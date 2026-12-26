"use client";

import { useRef, type ReactNode } from "react";
import { FiX } from "react-icons/fi";

/** Bouton + modale native (<dialog>) : accessible au clavier, fermeture par Echap ou clic sur le fond. */
export function AdminDialog({
  triggerLabel,
  triggerClassName = "ad-btn sm",
  title,
  subtitle,
  children,
  footer,
}: {
  triggerLabel: ReactNode;
  triggerClassName?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" className={triggerClassName} onClick={() => ref.current?.showModal()}>
        {triggerLabel}
      </button>
      <dialog
        ref={ref}
        className="ad-dialog"
        onClick={(event) => {
          if (event.target === ref.current) ref.current?.close();
        }}
      >
        <div className="ad-dialog-head">
          <div>
            <h2>{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <button type="button" className="ad-iconbtn" aria-label="Fermer" onClick={() => ref.current?.close()}>
            <FiX size={20} />
          </button>
        </div>
        <div className="ad-dialog-body">{children}</div>
        <div className="ad-dialog-foot">
          {footer}
          <button type="button" className="ad-btn" onClick={() => ref.current?.close()}>Fermer</button>
        </div>
      </dialog>
    </>
  );
}

/** Confirmation avant une action serveur reelle (activer/desactiver, etc.). */
export function ConfirmActionForm({
  action,
  label,
  title,
  message,
  confirmLabel,
  danger = false,
}: {
  action: () => void | Promise<void>;
  label: string;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" className={`ad-btn sm${danger ? " danger" : ""}`} onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog
        ref={ref}
        className="ad-dialog"
        onClick={(event) => {
          if (event.target === ref.current) ref.current?.close();
        }}
      >
        <div className="ad-dialog-head">
          <div>
            <h2>{title}</h2>
          </div>
        </div>
        <div className="ad-dialog-body"><p>{message}</p></div>
        <form action={action} className="ad-dialog-foot">
          <button type="button" className="ad-btn" onClick={() => ref.current?.close()}>Annuler</button>
          <button type="submit" className={`ad-btn ${danger ? "danger" : "primary"}`}>{confirmLabel}</button>
        </form>
      </dialog>
    </>
  );
}
