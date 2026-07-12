import { describe, it, expect } from 'vitest';
import { getMatches } from '../lib/matchResolver';
import { buildRoadToFinal, projectedResultsForUser } from '../lib/roadToFinal';
import { UserPicks } from '../lib/predictionStats';
import { ActualResult } from '../types';

describe('roadToFinal', () => {
  const results: Record<string, ActualResult> = {
    'g-a-1': { matchId: 'g-a-1', homeScore: 2, awayScore: 1 }
  };
  const matches = getMatches({}, results);
  const userPicks: UserPicks[] = [
    {
      userId: 'u1',
      displayName: 'Alice',
      picks: {
        'g-a-1': { matchId: 'g-a-1', homeScore: 2, awayScore: 1 },
        'g-a-2': { matchId: 'g-a-2', homeScore: 1, awayScore: 0 }
      }
    },
    {
      userId: 'u2',
      displayName: 'Bob',
      picks: {
        'g-a-1': { matchId: 'g-a-1', homeScore: 0, awayScore: 0 },
        'g-a-2': { matchId: 'g-a-2', homeScore: 2, awayScore: 2 }
      }
    }
  ];

  it('projectedResultsForUser merges picks for unfinished fixtures', () => {
    const projected = projectedResultsForUser(userPicks[0], results, matches);
    expect(projected['g-a-1']).toBeDefined();
    expect(projected['g-a-2']?.homeScore).toBe(1);
  });

  it('buildRoadToFinal returns player summaries and path', () => {
    const { players, road } = buildRoadToFinal(userPicks, results, matches, 'u1');
    expect(players).toHaveLength(2);
    expect(road?.userId).toBe('u1');
    expect(road?.nodes.length).toBeGreaterThan(0);
    expect(road?.projectedPoints).toBeGreaterThanOrEqual(road?.currentPoints ?? 0);
  });
});
