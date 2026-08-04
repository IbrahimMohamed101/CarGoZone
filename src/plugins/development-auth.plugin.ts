import fp from 'fastify-plugin';
import type { FastifyPluginCallback } from 'fastify';

import { env } from '../config/env.js';

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function splitHeader(value: string | undefined): string[] {
  if (value === undefined) {
    return [];
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

/**
 * Development and test adapter only.
 *
 * It lets local clients and automated tests populate request.currentUser until
 * the real Identity/JWT module is implemented. Production never trusts these
 * headers.
 */
export const developmentAuthPlugin = fp(
  ((app, _options, done) => {
    if (env.NODE_ENV === 'production') {
      done();
      return;
    }

    app.addHook('onRequest', (request, _reply, hookDone) => {
      const userId = firstHeader(request.headers['x-dev-user-id']);

      if (userId !== undefined && userId.trim().length > 0) {
        request.currentUser = {
          id: userId.trim(),
          roles: splitHeader(
            firstHeader(request.headers['x-dev-user-roles']),
          ),
          branchIds: splitHeader(
            firstHeader(request.headers['x-dev-user-branch-ids']),
          ),
        };
      }

      hookDone();
    });

    done();
  }) satisfies FastifyPluginCallback,
  {
    name: 'development-auth',
    fastify: '5.x',
    dependencies: ['request-context'],
  },
);
