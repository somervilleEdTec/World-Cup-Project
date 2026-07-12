// @vitest-environment node
import { describe, it, expect, afterAll, beforeEach } from 'vitest';
import { setupTestServer, teardownTestServer } from '../testHarness';
import { createPlayer } from './authHelpers';
import { computeReviewStats } from '../services/review';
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

describe('computeReviewStats', () => {
  it('returns review response shape with facts and player cards', async () => {
    await createPlayer(app, 'Review A', 'abc');
    await createPlayer(app, 'Review B', 'abc');

    const db = (await import('../database')).getDb();
    const users = await db.all<{ id: string }>(
      `SELECT id FROM users WHERE display_name IN ('Review A', 'Review B')`
    );

    for (const user of users) {
      await saveDraftPick(user.id, { matchId: 'g-a-1', homeScore: 1, awayScore: 0 }, PRE_LOCK_NOW);
    }

    const review = await computeReviewStats('2026-06-12T01:00:00Z');
    expect(review.meta.completedMatchCount).toBeGreaterThanOrEqual(0);
    expect(review.playerCards.length).toBe(2);
    expect(review.groupCards.length).toBe(12);
    expect(Array.isArray(review.facts)).toBe(true);
    expect(Array.isArray(review.beatTheBookies)).toBe(true);
    expect(Array.isArray(review.streaks)).toBe(true);
    expect(review.meta.oddsSource).toBe('fifa-implied');
  });
});
