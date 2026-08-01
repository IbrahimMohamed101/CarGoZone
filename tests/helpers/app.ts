import { afterEach } from 'vitest';

import { buildApp } from '../../src/app.js';

type App = Awaited<ReturnType<typeof buildApp>>;

const openApps: App[] = [];

afterEach(async () => {
  await Promise.all(openApps.splice(0).map(async (app) => app.close()));
});

export async function createTestApp(): Promise<App> {
  const app = await buildApp();
  openApps.push(app);
  return app;
}
