'use client';

import { useEffect, useRef } from 'react';
import { TriangleAlert } from 'lucide-react';
import type { ErrorSeverity } from '@/lib/api/errors';
import styles from './ErrorModal.module.css';

export interface ErrorModalProps {
  open: boolean;
  title: string;
  description: string;
  severity?: ErrorSeverity;
  detail?: string;
  requestId?: string;
  retry?: () => void;
  onClose: () => void;
}

export function ErrorModal({
  open,
  title,
  description,
  severity = 'error',
  detail,
  requestId,
  retry,
  onClose,
}: ErrorModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="tl-error-title"
      aria-describedby="tl-error-description"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className={styles.container}>
        <header className={styles.header}>
          <span className={`${styles.icon} ${styles[severity]}`} aria-hidden>
            <TriangleAlert size={20} />
          </span>
          <h2 id="tl-error-title" className={styles.title}>{title}</h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Dismiss error">
            ×
          </button>
        </header>

        <p id="tl-error-description" className={styles.description}>{description}</p>

        {detail || requestId ? (
          <details className={styles.details}>
            <summary className={styles.summary}>Technical details</summary>
            {detail ? <p className={styles.detailText}>{detail}</p> : null}
            {requestId ? <p className={styles.requestId}>Request ID: {requestId}</p> : null}
          </details>
        ) : null}

        <footer className={styles.actions}>
          <button
            type="button"
            className={retry ? 'tl-btn' : 'tl-btn tl-btn-primary'}
            onClick={onClose}
            autoFocus={!retry}
          >
            Close
          </button>
          {retry ? (
            <button
              type="button"
              className="tl-btn tl-btn-primary"
              onClick={() => {
                onClose();
                retry();
              }}
              autoFocus
            >
              Try again
            </button>
          ) : null}
        </footer>
      </div>
    </dialog>
  );
}