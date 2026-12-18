export type AppErrorCode = 'NETWORK' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'VALIDATION' | 'AUTH' | 'UNKNOWN';

const I18N_KEY: Record<AppErrorCode, string> = {
  NETWORK: 'errors.network',
  FORBIDDEN: 'errors.forbidden',
  NOT_FOUND: 'errors.notFound',
  CONFLICT: 'errors.conflict',
  VALIDATION: 'errors.validation',
  AUTH: 'auth.invalidCredentials',
  UNKNOWN: 'errors.generic',
};

/**
 * Normalised error for UI layers. `message` is the server's human message
 * when it is safe to show (our own RPC validation messages), otherwise a
 * generic one; `i18nKey` gives a translatable fallback.
 */
export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly i18nKey: string;
  readonly details?: unknown;

  constructor(code: AppErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.i18nKey = I18N_KEY[code];
    this.details = details;
  }
}

interface PgLikeError {
  message?: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
  status?: number;
  name?: string;
}

/** Maps PostgREST / Postgres / Auth / fetch errors to AppError. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const e = (error ?? {}) as PgLikeError;
  const message = e.message ?? 'Unknown error';

  if (error instanceof TypeError && /fetch|network/i.test(message)) return new AppError('NETWORK', message, error);
  if (/Failed to fetch|NetworkError|Network request failed/i.test(message)) return new AppError('NETWORK', message, error);
  if (e.name === 'AuthApiError' || e.name === 'AuthError') return new AppError('AUTH', message, error);

  switch (e.code) {
    case '42501': // insufficient_privilege / RLS violation
      return new AppError('FORBIDDEN', message, error);
    case 'P0002': // no_data_found raised by our RPCs
    case 'PGRST116':
      return new AppError('NOT_FOUND', message, error);
    case '40001': // stale version
    case '23505': // unique violation
      return new AppError('CONFLICT', message, error);
    case '22023': // invalid_parameter_value raised by our RPCs – message is user-facing
    case '23514': // check violation
    case '23502':
    case '22P02':
    case 'P0001':
      return new AppError('VALIDATION', message, error);
  }
  return new AppError('UNKNOWN', message, error);
}

/** The `data` type of the success branch of a Supabase response union. */
type DataOf<R> = R extends { error: null; data: infer D } ? D : never;

/** Unwraps a Supabase response, throwing AppError on failure. */
export function unwrap<R extends { data: unknown; error: unknown }>(res: R): DataOf<R> {
  if (res.error) throw toAppError(res.error);
  return res.data as DataOf<R>;
}

/** Like unwrap, but also requires a non-null value. */
export function unwrapOne<R extends { data: unknown; error: unknown }>(res: R): NonNullable<DataOf<R>> {
  const data = unwrap(res);
  if (data == null) throw new AppError('NOT_FOUND', 'Not found');
  return data as NonNullable<DataOf<R>>;
}

/** Throws when a Supabase call returned an error. */
export function check(error: unknown): void {
  if (error) throw toAppError(error);
}
