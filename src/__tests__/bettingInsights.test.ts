import { describe, it, expect } from 'vitest';
import { getMatches } from '../lib/matchResolver';
import {
  buildBeatTheBookies,
  buildTopStreaks,
  mergeBettingReviewFacts
} from '../lib/bettingInsights';
import { UserPicks } from '../lib/predictionStats';
import { ActualResult } from '../types';

function makeUser(id: string, name: string, picks: UserPicks['picks']): UserPicks {
  return { userId: id, displayName: name, picks };
}

describe('bettingInsights', () => {
  const results: Record<string, ActualResult> = {
    'g-a-1': { matchId: 'g-a-1', homeScore: 2, awayScore: 1 },
    'g-a-2': { matchId: 'g-a-2', homeScore: 1, awayScore: 0 },
    'g-a-3': { matchId: 'g-a-3', homeScore: 0, awayScore: 0 },
    'g-b-1': { matchId: 'g-b-1', homeScore: 3, awayScore: 1 },
    'g-b-2': { matchId: 'g-b-2', homeScore: 2, awayScore: 2 }
  };
  const matches = getMatches({}, results);

  const userPicks: UserPicks[] = [
    makeUser('u1', 'Alice', {
      'g-a-1': { matchId: 'g-a-1', homeScore: 2, awayScore: 1 },
      'g-a-2': { matchId: 'g-a-2', homeScore: 1, awayScore: 0 },
      'g-a-3': { matchId: 'g-a-3', homeScore: 0, awayScore: 0 },
      'g-b-1': { matchId: 'g-b-1', homeScore: 3, awayScore: 1 },
      'g-b-2': { matchId: 'g-b-2', homeScore: 1, awayScore: 1 }
    }),
    makeUser('u2', 'Bob', {
      'g-a-1': { matchId: 'g-a-1', homeScore: 0, awayScore: 2 },
      'g-a-2': { matchId: 'g-a-2', homeScore: 0, awayScore: 1 },
      'g-a-3': { matchId: 'g-a-3', homeScore: 1, awayScore: 1 },
      'g-b-1': { matchId: 'g-b-1', homeScore: 0, awayScore: 3 },
      'g-b-2': { matchId: 'g-b-2', homeScore: 2, awayScore: 2 }
    })
  ];

  it('buildBeatTheBookies ranks Alice above Bob on edge', () => {
    const rows = buildBeatTheBookies(userPicks, results, matches, { revealNames: true });
    expect(rows).toHaveLength(2);
    expect(rows[0].name).toBe('Alice');
    expect(rows[0].edgePp).toBeGreaterThan(rows[1].edgePp);
    expect(rows[0].underdogHits).toBeGreaterThanOrEqual(0);
  });

  it('buildTopStreaks finds Alice streak of exact results', () => {
    const streaks = buildTopStreaks(userPicks, results, matches, { revealNames: true });
    expect(streaks.length).toBeGreaterThan(0);
    expect(streaks[0].name).toBe('Alice');
    expect(streaks[0].length).toBeGreaterThanOrEqual(3);
    expect(streaks[0].oneInN).toBeGreaterThan(1);
  });

  it('mergeBettingReviewFacts swaps table facts for betting facts', () => {
    const base = [
      { id: 'tightest-race', icon: 'x', title: 'T', text: 'tight' },
      { id: 'points-leader', icon: 'x', title: 'P', text: 'lead' }
    ];
    const merged = mergeBettingReviewFacts(
      base,
      [
        {
          userId: 'u1',
          name: 'Alice',
          matches: 5,
          impliedBaselinePct: 40,
          actualHitPct: 80,
          edgePp: 40,
          underdogHits: 2,
          underdogPicks: 3
        }
      ],
      [
        {
          userId: 'u1',
          name: 'Alice',
          length: 5,
          matches: [],
          combinedImpliedPct: 5,
          oneInN: 20
        }
      ]
    );
    expect(merged.some((f) => f.id === 'beat-the-bookies')).toBe(true);
    expect(merged.some((f) => f.id === 'hot-streak')).toBe(true);
    expect(merged.some((f) => f.id === 'tightest-race')).toBe(false);
  });
});
