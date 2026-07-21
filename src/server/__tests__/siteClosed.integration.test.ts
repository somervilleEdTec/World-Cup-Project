// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { closeDatabase, replaceDatabaseForTests } from '../database';
import { createSqliteClient } from '../database/sqliteClient';
import { resetDatabase } from '../database/migrate';

describe('SITE_CLOSED gate', () => {
  afterEach(async () => {
    delete process.env.SITE_CLOSED;
    await closeDatabase();
  });

  it('keeps health and blocks other API routes', async () => {
    process.env.SITE_CLOSED = '1';
    const db = createSqliteClient(':memory:');
    await resetDatabase(db);
    await replaceDatabaseForTests(db);

    const app = createApp();

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body).toMatchObject({ ok: true, siteClosed: true });

    const login = await request(app)
      .post('/api/auth/login')
      .send({ displayName: 'Anyone', password: 'x' });
    expect(login.status).toBe(503);
    expect(login.body).toMatchObject({ error: 'SITE_CLOSED', siteClosed: true });

    const leaderboard = await request(app).get('/api/leaderboard');
    expect(leaderboard.status).toBe(503);
  });
});
