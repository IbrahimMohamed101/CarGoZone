import { describe, expect, it } from 'vitest';

import { AppError } from '../../src/shared/errors/app-error.js';

describe('AppError', () => {
  it('keeps the public error contract', () => {
    const error = new AppError({
      code: 'EXAMPLE_ERROR',
      message: 'Example message',
      statusCode: 409,
      details: { field: 'example' },
    });

    expect(error.code).toBe('EXAMPLE_ERROR');
    expect(error.message).toBe('Example message');
    expect(error.statusCode).toBe(409);
    expect(error.details).toEqual({ field: 'example' });
  });
});
