import type { Pool } from 'pg';

export interface CurrentUser {
  id: string;
  branchIds: string[];
  roles: string[];
}

declare module 'fastify' {
  interface FastifyInstance {
    db: Pool;
  }

  interface FastifyRequest {
    startedAt: number;
    currentUser: CurrentUser | null;
  }
}
