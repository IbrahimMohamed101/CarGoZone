import type { CurrentUser } from '../../types/fastify.js';
import { AppError } from '../errors/app-error.js';
import { ErrorCode } from '../errors/error-codes.js';

export const InternalRole = {
  admin: 'admin',
  officeEmployee: 'office_employee',
} as const;

export type InternalRoleCode = (typeof InternalRole)[keyof typeof InternalRole];

export function requireAuthenticatedUser(
  currentUser: CurrentUser | null,
): CurrentUser {
  if (currentUser === null) {
    throw new AppError({
      code: ErrorCode.unauthenticated,
      message: 'Authentication is required.',
      statusCode: 401,
    });
  }

  return currentUser;
}

export function assertCanCreateShipment(
  user: CurrentUser,
  originBranchId: string,
): void {
  const isAdmin = user.roles.includes(InternalRole.admin);
  const isOfficeEmployee = user.roles.includes(InternalRole.officeEmployee);

  if (!isAdmin && !isOfficeEmployee) {
    throw new AppError({
      code: ErrorCode.forbidden,
      message: 'You are not allowed to create shipments.',
      statusCode: 403,
    });
  }

  if (!isAdmin && !user.branchIds.includes(originBranchId)) {
    throw new AppError({
      code: ErrorCode.originBranchForbidden,
      message: 'You are not assigned to the origin branch.',
      statusCode: 403,
    });
  }
}
