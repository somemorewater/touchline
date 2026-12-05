import { ApiError } from './client';

export type ErrorSeverity = 'error' | 'warning' | 'info';

export interface NormalizedError {
  title: string;
  description: string;
  severity: ErrorSeverity;
  detail?: string;
  requestId?: string;
  retryable: boolean;
}

const GENERIC_TITLE = 'Something went wrong';
const GENERIC_DESCRIPTION = "We couldn't complete your request. Please try again.";

/**
 * Turn any thrown value into a safe, user-facing error description.
 *
 * Backend messages are only ever surfaced through `detail` (never the title or
 * summary), and only as the already-sanitized `ApiError.message` plus
 * validation field messages. Stack traces, SQL, tokens and other internal
 * values are never read or returned.
 */
export function normalizeError(error: unknown): NormalizedError {
  if (error instanceof ApiError) return fromApiError(error);

  if (error instanceof Error) {
    const message = error.message.trim();
    return {
      title: GENERIC_TITLE,
      description: message || GENERIC_DESCRIPTION,
      severity: 'error',
      retryable: false,
    };
  }

  return {
    title: GENERIC_TITLE,
    description: GENERIC_DESCRIPTION,
    severity: 'error',
    retryable: true,
  };
}

function fromApiError(error: ApiError): NormalizedError {
  const detail = buildDetail(error);

  if (error.status === 0 || error.code === 'NETWORK_ERROR') {
    return {
      title: 'Connection problem',
      description: "We couldn't reach the server. Check your connection and try again.",
      severity: 'error',
      retryable: true,
    };
  }

  if (error.status === 401 || error.status === 403) {
    return {
      title: 'Access denied',
      description: "You don't have permission to perform this action.",
      severity: 'error',
      detail,
      requestId: error.requestId,
      retryable: false,
    };
  }

  if (error.status === 400 || error.status === 422) {
    return {
      title: 'Unable to save changes',
      description: 'Some information is missing or invalid. Review the form and try again.',
      severity: 'warning',
      detail,
      requestId: error.requestId,
      retryable: false,
    };
  }

  if (error.status === 404) {
    return {
      title: 'Not found',
      description: "The item you're trying to reach no longer exists or is not available.",
      severity: 'info',
      detail,
      requestId: error.requestId,
      retryable: false,
    };
  }

  if (error.status === 409) {
    return {
      title: 'Conflict',
      description: 'This action conflicts with the current state of the record. Refresh and try again.',
      severity: 'warning',
      detail,
      requestId: error.requestId,
      retryable: false,
    };
  }

  if (error.status >= 500) {
    return {
      title: GENERIC_TITLE,
      description: GENERIC_DESCRIPTION,
      severity: 'error',
      detail,
      requestId: error.requestId,
      retryable: true,
    };
  }

  return {
    title: GENERIC_TITLE,
    description: error.message.trim() || GENERIC_DESCRIPTION,
    severity: 'error',
    detail,
    requestId: error.requestId,
    retryable: true,
  };
}

function buildDetail(error: ApiError): string | undefined {
  const parts: string[] = [];
  if (error.message.trim()) parts.push(error.message.trim());
  for (const entry of error.details) {
    if (entry.message.trim()) parts.push(entry.message.trim());
  }
  const unique = [...new Set(parts)];
  return unique.length > 0 ? unique.join(' · ') : undefined;
}