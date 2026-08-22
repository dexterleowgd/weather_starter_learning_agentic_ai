import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

describe('server API', () => {
  let tempDir: string;
  let app: Awaited<ReturnType<typeof import('./server.js').createApp>>;

  beforeAll(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'weather-starter-server-test-'));
    process.env.DATABASE_PATH = join(tempDir, 'weather.db');
    process.env.LOG_LEVEL = 'silent';

    const { createApp } = await import('./server.js');
    app = await createApp({ serveFrontend: false, enableRequestLogging: false });
  });

  afterAll(async () => {
    const { closeDatabase } = await import('./db.js');
    closeDatabase();
    await rm(tempDir, { recursive: true, force: true });
  });

  it('reports a healthy status', async () => {
    await request(app).get('/health').expect(200, { status: 'healthy' });
  });

  it('accepts a valid frontend interaction log', async () => {
    const response = await request(app)
      .post('/api/logs')
      .send({
        event: 'location_refresh.clicked',
        metadata: { locationId: 12 },
        page: '/locations/12',
      });

    expect(response.status).toBe(204);
    expect(response.body).toEqual({});
  });

  it.each([
    {},
    { event: '' },
    { event: 'UPPERCASE_EVENT' },
    { event: 'contains spaces' },
    { event: `a${'b'.repeat(64)}` },
  ])('rejects invalid frontend interaction log %#', async (payload) => {
    await request(app).post('/api/logs').send(payload).expect(422, {
      detail: 'event is required',
    });
  });
});
