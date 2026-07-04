import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildKnockoutMatches } from '../lib/bracketEngine';
import { formatKickoffBst } from '../lib/formatDateTime';
import { getMatches } from '../lib/matchResolver';
import {
  OFFICIAL_KICKOFFS,
  OFFICIAL_KICKOFF_COUNT,
  officialKickoffFor
} from '../data/officialKickoffs';
import { GROUP_STAGE_KICKOFFS } from '../data/groupStageKickoffs';
import { KNOCKOUT_STAGE_KICKOFFS } from '../data/knockoutStageKickoffs';
import { groupMatches } from '../data/tournament';
import {
  OFFICIAL_KNOCKOUT_FIXTURE_ORIENTATIONS
} from '../data/officialKnockoutFixtureOrientations';

/** Canonical FIFA match numbers 73–104 → UTC kickoff (fifa.com, verified 2026-07-04). */
const FIFA_KNOCKOUT_KICKOFFS_BY_MATCH_NUMBER: Record<number, string> = {
  73: '2026-06-28T19:00:00.000Z',
  74: '2026-06-29T20:30:00.000Z',
  75: '2026-06-30T01:00:00.000Z',
  76: '2026-06-29T17:00:00.000Z',
  77: '2026-06-30T21:00:00.000Z',
  78: '2026-06-30T17:00:00.000Z',
  79: '2026-07-01T01:00:00.000Z',
  80: '2026-07-01T16:00:00.000Z',
  81: '2026-07-02T00:00:00.000Z',
  82: '2026-07-01T20:00:00.000Z',
  83: '2026-07-02T23:00:00.000Z',
  84: '2026-07-02T19:00:00.000Z',
  85: '2026-07-03T03:00:00.000Z',
  86: '2026-07-03T22:00:00.000Z',
  87: '2026-07-04T01:00:00.000Z',
  88: '2026-07-03T18:00:00.000Z',
  89: '2026-07-04T17:00:00.000Z',
  90: '2026-07-04T21:00:00.000Z',
  91: '2026-07-05T20:00:00.000Z',
  92: '2026-07-06T00:00:00.000Z',
  93: '2026-07-06T19:00:00.000Z',
  94: '2026-07-07T00:00:00.000Z',
  95: '2026-07-07T16:00:00.000Z',
  96: '2026-07-07T20:00:00.000Z',
  97: '2026-07-09T20:00:00.000Z',
  98: '2026-07-10T19:00:00.000Z',
  99: '2026-07-11T21:00:00.000Z',
  100: '2026-07-12T01:00:00.000Z',
  101: '2026-07-14T19:00:00.000Z',
  102: '2026-07-15T19:00:00.000Z',
  103: '2026-07-18T21:00:00.000Z',
  104: '2026-07-19T19:00:00.000Z'
};

/** Legacy wrong kickoffs from the removed per-group offset formula. */
const LEGACY_WRONG_KICKOFFS: Record<string, string> = {
  'g-a-1': '2026-06-11T16:00:00.000Z',
  'g-a-3': '2026-06-12T16:00:00.000Z',
  'g-l-1': '2026-06-22T16:00:00.000Z'
};

describe('fixture schedule audit — all 104 official kickoffs', () => {
  it('defines exactly 104 official kickoffs (72 group + 32 knockout)', () => {
    expect(Object.keys(GROUP_STAGE_KICKOFFS)).toHaveLength(72);
    expect(Object.keys(KNOCKOUT_STAGE_KICKOFFS)).toHaveLength(32);
    expect(OFFICIAL_KICKOFF_COUNT).toBe(104);
  });

  it('resolves every group and knockout match through getMatches with official kickoffs', () => {
    const matches = getMatches({}, {});
    expect(matches).toHaveLength(104);
    for (const match of matches) {
      expect(match.kickoff).toBe(OFFICIAL_KICKOFFS[match.id]);
      expect(match.kickoff).not.toBe(LEGACY_WRONG_KICKOFFS[match.id]);
    }
  });

  it('does not use legacy wrong kickoffs anywhere in the schedule', () => {
    for (const [id, wrong] of Object.entries(LEGACY_WRONG_KICKOFFS)) {
      expect(officialKickoffFor(id)).not.toBe(wrong);
    }
  });

  it('buildKnockoutMatches uses official FIFA knockout kickoffs', () => {
    const ko = buildKnockoutMatches({}, {});
    expect(ko).toHaveLength(32);
    for (const match of ko) {
      expect(match.kickoff).toBe(KNOCKOUT_STAGE_KICKOFFS[match.id]);
    }
  });

  it('static groupMatches match GROUP_STAGE_KICKOFFS (no inline formula)', () => {
    for (const match of groupMatches) {
      expect(match.kickoff).toBe(GROUP_STAGE_KICKOFFS[match.id]);
    }
  });

  it('maps each knockout fixture kickoff to its FIFA match number schedule', () => {
    for (const [matchId, kickoff] of Object.entries(KNOCKOUT_STAGE_KICKOFFS)) {
      const orientation = OFFICIAL_KNOCKOUT_FIXTURE_ORIENTATIONS[matchId];
      expect(orientation, `missing orientation for ${matchId}`).toBeTruthy();
      const expected = FIFA_KNOCKOUT_KICKOFFS_BY_MATCH_NUMBER[orientation!.fifaMatchNumber];
      expect(expected, `missing FIFA kickoff for match ${orientation!.fifaMatchNumber}`).toBeTruthy();
      expect(kickoff).toBe(expected);
    }
  });
});

describe('BST display audit', () => {
  it('formats opening match as 20:00 BST in June (Europe/London)', () => {
    expect(formatKickoffBst('2026-06-11T19:00:00.000Z')).toContain('20:00');
    expect(formatKickoffBst('2026-06-11T19:00:00.000Z')).toMatch(/BST$/);
  });

  it('FixturePickCard uses formatKickoffBst for kickoff labels', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/FixturePickCard.tsx'), 'utf8');
    expect(src).toMatch(/formatKickoffBst\(match\.kickoff\)/);
    expect(src).not.toMatch(/toLocaleString/);
  });

  it('ComparisonPage uses shared fixture labels and BST kickoffs', () => {
    const src = readFileSync(join(process.cwd(), 'src/pages/ComparisonPage.tsx'), 'utf8');
    expect(src).toMatch(/formatFixtureOptionLabel\(fixture, teams\)/);
    expect(src).toMatch(/formatKickoffBst\(data\.match\.kickoff\)/);
  });

  it('AdminPage uses formatOptionalKickoffBst for sync timestamps', () => {
    const src = readFileSync(join(process.cwd(), 'src/pages/AdminPage.tsx'), 'utf8');
    expect(src).toMatch(/formatOptionalKickoffBst/);
  });
});
