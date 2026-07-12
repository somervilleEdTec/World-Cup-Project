// @vitest-environment node
import { describe, it, expect, afterAll, beforeEach } from 'vitest';
import { setupTestServer, teardownTestServer } from '../testHarness';
import { createPlayer } from './authHelpers';
import { computeBookiesStats } from '../services/bookies';
import { saveDraftPick } from '../services/predictions';
import type { Express } from 'express';

const PRE_LOCK_NOW = '2026-06-11T18:00:00Z';

let app: Express;

beforeEach(async () => {
  app = await setupTestServer();
});

afterAll(async () => {
  await teardownTestServer();
});

describe('computeBookiesStats', () => {
  it('returns bookies response shape with edge table and streaks', async () => {
    await createPlayer(app, 'Bookies A', 'abc');
    await createPlayer(app, 'Bookies B', 'abc');

    const db = (await import('../database')).getDb();
    const users = await db.all<{ id: string }>(
      `SELECT id FROM users WHERE display_name IN ('Bookies A', 'Bookies B')`
    );

    for (const user of users) {
      await saveDraftPick(user.id, { matchId: 'g-a-1', homeScore: 1, awayScore: 0 }, PRE_LOCK_NOW);
    }

    const bookies = await computeBookiesStats('2026-06-12T01:00:00Z');
    expect(bookies.meta.oddsSource).toBe('fifa-implied');
    expect(Array.isArray(bookies.beatTheBookies)).toBe(true);
    expect(Array.isArray(bookies.streaks)).toBe(true);
    expect(Array.isArray(bookies.exactScoreStreaks)).toBe(true);
    expect(bookies.exactScoreStreaks.every((s) => s.length >= 2 || s.length === 0)).toBe(true);
    expect(Array.isArray(bookies.facts)).toBe(true);
  });
});
