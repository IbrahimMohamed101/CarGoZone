import 'dotenv/config';

import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  HOST: z.string().trim().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().positive().max(65_535).default(3000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  DATABASE_URL: z
    .url()
    .refine(
      (value) => ['postgres:', 'postgresql:'].includes(new URL(value).protocol),
      {
        message: 'DATABASE_URL must use the postgres or postgresql protocol',
      },
    ),
  DB_POOL_MAX: z.coerce.number().int().positive().max(100).default(10),
});

export type Environment = z.infer<typeof envSchema>;

export function parseEnvironment(input: NodeJS.ProcessEnv): Environment {
  const parsedEnv = envSchema.safeParse(input);

  if (!parsedEnv.success) {
    const details = z.treeifyError(parsedEnv.error);
    throw new Error(
      `Invalid environment variables: ${JSON.stringify(details)}`,
    );
  }

  return parsedEnv.data;
}

export const env = Object.freeze(parseEnvironment(process.env));
