'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ErrorModal } from '@/components/ui/ErrorModal';
import { normalizeError, type ErrorSeverity } from '@/lib/api/errors';

export interface ErrorReportOptions {
  title?: string;
  description?: string;
  severity?: ErrorSeverity;
  /** Supply only when retrying is safe; the modal then offers "Try again". */
  retry?: () => void;
}

interface ErrorReporter {
  report: (error: unknown, options?: ErrorReportOptions) => void;
  dismiss: () => void;
}

interface ActiveError {
  title: string;
  description: string;
  severity: ErrorSeverity;
  detail?: string;
  requestId?: string;
  retry?: () => void;
}

const ErrorReporterContext = createContext<ErrorReporter | null>(null);

export function ErrorProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<ActiveError | null>(null);
  const signatureRef = useRef<string | null>(null);

  const dismiss = useCallback(() => {
    signatureRef.current = null;
    setActive(null);
  }, []);

  const report = useCallback((error: unknown, options: ErrorReportOptions = {}) => {
    const normalized = normalizeError(error);
    const next: ActiveError = {
      title: options.title ?? normalized.title,
      description: options.description ?? normalized.description,
      severity: options.severity ?? normalized.severity,
      detail: normalized.detail,
      requestId: normalized.requestId,
      retry: options.retry,
    };

    // Collapse the same failure reported by more than one layer.
    const signature = `${next.title}|${next.description}|${next.detail ?? ''}`;
    if (signatureRef.current === signature) return;
    signatureRef.current = signature;
    setActive(next);
  }, []);

  const value = useMemo<ErrorReporter>(() => ({ report, dismiss }), [report, dismiss]);

  return (
    <ErrorReporterContext.Provider value={value}>
      {children}
      <ErrorModal
        open={active !== null}
        title={active?.title ?? ''}
        description={active?.description ?? ''}
        severity={active?.severity}
        detail={active?.detail}
        requestId={active?.requestId}
        retry={active?.retry}
        onClose={dismiss}
      />
    </ErrorReporterContext.Provider>
  );
}

export function useErrorReporter(): ErrorReporter {
  const context = useContext(ErrorReporterContext);
  if (!context) {
    throw new Error('useErrorReporter must be used within an ErrorProvider.');
  }
  return context;
}