// @vitest-environment node
import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { createSqliteClient } from '../database/sqliteClient';
import { resetDatabase } from '../database/migrate';
import { replaceDatabaseForTests, closeDatabase, getDb } from '../database';
import { repairOfficialKickoffs } from '../kickoffs';
import { KNOCKOUT_STAGE_KICKOFFS } from '../../data/knockoutStageKickoffs';
import { buildKnockoutMatches } from '../../lib/bracketEngine';
import { picksFromActuals } from '../../lib/pickUtils';
import { evaluateMatchScoring } from '../../lib/matchScoring';
import { groupMatches } from '../../data/tournament';
import { ActualResult } from '../../types';

describe('kickoff repair preserves predictions', () => {
  beforeEach(async () => {
    await closeDatabase();
    const db = createSqliteClient(':memory:');
    await resetDatabase(db);
    await replaceDatabaseForTests(db);
  });

  afterAll(async () => {
    await closeDatabase();
  });

  it('updates match_kickoffs without touching predictions keyed by bracket match_id', async () => {
    const db = getDb();
    const now = '2026-07-04T12:00:00.000Z';

    await db.run(
      `INSERT INTO users (id, email, password_hash, display_name, is_admin, must_change_password, created_at)
       VALUES ('u1', 'u1@test.local', 'hash', 'Player', 0, 0, ?)`,
      [now]
    );

    await db.run(
      `INSERT INTO predictions (user_id, match_id, state, home_score, away_score, progressing_team_id, reviewed, updated_at)
       VALUES ('u1', 'r16-2', 'committed', 2, 1, 'canada', 1, ?)`,
      [now]
    );

    const before = await db.get<{ match_id: string; home_score: number; away_score: number }>(
      `SELECT match_id, home_score, away_score FROM predictions WHERE user_id = 'u1' AND match_id = 'r16-2'`
    );

    await db.run(
      `INSERT INTO match_kickoffs (match_id, kickoff, source, updated_at)
       VALUES ('r16-2', '2026-07-04T21:00:00.000Z', 'fifa-official-static', ?)`,
      [now]
    );

    await repairOfficialKickoffs(db);

    const after = await db.get<{ match_id: string; home_score: number; away_score: number }>(
      `SELECT match_id, home_score, away_score FROM predictions WHERE user_id = 'u1' AND match_id = 'r16-2'`
    );
    expect(after).toEqual(before);

    const kickoff = await db.get<{ kickoff: string }>(
      `SELECT kickoff FROM match_kickoffs WHERE match_id = 'r16-2'`
    );
    expect(kickoff?.kickoff).toBe(KNOCKOUT_STAGE_KICKOFFS['r16-2']);
  });

  it('scores predictions against resolved teams on the bracket slot, not FIFA match number', () => {
    const actuals: Record<string, ActualResult> = {};
    const finishGroup = (groupId: string) => {
      groupMatches
        .filter((m) => m.group === groupId)
        .forEach((m) => {
          actuals[m.id] = {
            matchId: m.id,
            homeScore: 1,
            awayScore: 0,
            progressingTeamId: m.homeTeamId
          };
        });
    };
    'ABCDEFGHIJKL'.split('').forEach(finishGroup);
    actuals['r32-1'] = { matchId: 'r32-1', homeScore: 0, awayScore: 0, progressingTeamId: 'canada' };
    actuals['r32-3'] = { matchId: 'r32-3', homeScore: 0, awayScore: 0, progressingTeamId: 'morocco' };

    const picks = picksFromActuals(actuals);
    const r16_2 = buildKnockoutMatches(picks, actuals).find((m) => m.id === 'r16-2')!;

    expect(r16_2.homeTeamId).toBe('canada');
    expect(r16_2.awayTeamId).toBe('morocco');
    expect(r16_2.kickoff).toBe(KNOCKOUT_STAGE_KICKOFFS['r16-2']);

    const pick = {
      matchId: 'r16-2',
      homeScore: 2,
      awayScore: 1,
      progressingTeamId: 'canada'
    };
    const actual = { matchId: 'r16-2', homeScore: 2, awayScore: 1, progressingTeamId: 'canada' };
    const scoring = evaluateMatchScoring(pick, actual, 'R16', r16_2);
    expect(scoring.exactScore).toBe(true);
    expect(scoring.correctResult).toBe(true);
  });
});
