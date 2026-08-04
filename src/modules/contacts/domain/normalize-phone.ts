import { AppError } from '../../../shared/errors/app-error.js';
import { ErrorCode } from '../../../shared/errors/error-codes.js';

export function normalizePhone(phone: string): string {
  let normalized = phone.trim().replace(/[\s().-]/g, '');

  if (normalized.startsWith('00')) {
    normalized = `+${normalized.slice(2)}`;
  }

  if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
    throw new AppError({
      code: ErrorCode.invalidPhoneNumber,
      message:
        'Phone numbers must use an international format such as +2010...',
      statusCode: 422,
    });
  }

  return normalized;
}
