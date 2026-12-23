export type AppErrorCode =
  | 'INVALID_DOCUMENT'
  | 'UNSUPPORTED_DOCUMENT_VERSION'
  | 'PERMISSION_DENIED'
  | 'FILE_NOT_FOUND'
  | 'SAVE_FAILED'
  | 'MEDIA_NOT_FOUND'
  | 'EXPORT_FAILED'
  | 'CANCELLED';

export class AppError extends Error {
  code: AppErrorCode;
  constructor(code: AppErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'AppError';
  }
}

export function getFriendlyErrorMessage(err: unknown): string {
  if (err instanceof AppError) return err.message;
  if (err && typeof err === 'object' && 'message' in err) {
    return String((err as { message: unknown }).message);
  }
  return 'Ha ocurrido un error inesperado.';
}
