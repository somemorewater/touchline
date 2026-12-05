'use client';

import { useCallback, useState } from 'react';
import type { ReactNode } from 'react';
import { normalizeError } from '@/lib/api/errors';
import { useErrorReporter } from '@/features/errors/ErrorProvider';
import styles from './Admin.module.css';

/**
 * Shared async-action state for every admin form.
 *
 * Failures are surfaced through the centralized error modal (see
 * `ErrorProvider`); successful actions keep the inline success feedback.
 */
export function useAdminAction() {
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { report } = useErrorReporter();

  const run = useCallback(async function runAction(
    key: string,
    action: () => Promise<string | void>,
  ) {
    setPending(key);
    setNotice(null);
    try {
      const message = await action();
      if (message) setNotice(message);
    } catch (cause) {
      const retryable = normalizeError(cause).retryable;
      report(
        cause,
        retryable ? { retry: () => { void runAction(key, action); } } : undefined,
      );
    } finally {
      setPending(null);
    }
  }, [report]);

  return { pending, notice, setNotice, run };
}

export function Feedback({ notice }: { notice: string | null }) {
  return notice ? <p className="tl-alert tl-alert-success" role="status">{notice}</p> : null;
}

export function AdminSection({
  title,
  description,
  children,
  actions,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className={styles.section}>
      <header className={styles.sectionHead}>
        <div>
          <h2>{title}</h2>
          {description ? <p className="tl-muted">{description}</p> : null}
        </div>
        {actions ? <div className={styles.sectionActions}>{actions}</div> : null}
      </header>
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="tl-field">
      <span className="tl-label">{label}</span>
      {children}
      {hint ? <span className="tl-muted">{hint}</span> : null}
    </label>
  );
}

export function statusLabel(value: string | null | undefined): string {
  if (!value) return 'Not set';
  return value.replaceAll('_', ' ').replace(/^\w/, (letter) => letter.toUpperCase());
}