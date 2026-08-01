import { describe, expect, it } from 'vitest';

import { parseEnvironment } from '../../src/config/env.js';

const validEnvironment = {
  NODE_ENV: 'test',
  HOST: '127.0.0.1',
  PORT: '3000',
  LOG_LEVEL: 'silent',
  DATABASE_URL: 'postgresql://user:password@localhost:5432/cargo_zone',
};

describe('environment validation', () => {
  it('parses and normalizes valid values', () => {
    const parsed = parseEnvironment(validEnvironment);

    expect(parsed.PORT).toBe(3000);
    expect(parsed.DB_POOL_MAX).toBe(10);
    expect(parsed.NODE_ENV).toBe('test');
  });

  it('rejects a missing database URL', () => {
    const invalidEnvironment: NodeJS.ProcessEnv = { ...validEnvironment };
    delete invalidEnvironment.DATABASE_URL;

    expect(() => parseEnvironment(invalidEnvironment)).toThrow(
      'Invalid environment variables',
    );
  });

  it('rejects a non-PostgreSQL database URL', () => {
    expect(() =>
      parseEnvironment({
        ...validEnvironment,
        DATABASE_URL: 'https://example.com',
      }),
    ).toThrow('Invalid environment variables');
  });
});
