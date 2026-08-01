import type { Pool } from 'pg';

export interface CurrentUser {
  id: string;
  branchIds: string[];
  roles: string[];
}

declare module 'fastify' {
  interface FastifyInstance {
    db: Pool;
    checkDatabase: () => Promise<void>;
  }

  interface FastifyRequest {
    startedAt: bigint;
    currentUser: CurrentUser | null;
  }
}
