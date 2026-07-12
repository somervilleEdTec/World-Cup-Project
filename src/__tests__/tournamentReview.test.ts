import { describe, it, expect } from 'vitest';
import { getMatches } from '../lib/matchResolver';
import {
  buildGroupPerformanceCards,
  buildPlayerPerformanceCards,
  buildPointsTimeline,
  computeReviewFacts
} from '../lib/tournamentReview';
import { computeGroupConsensus } from '../lib/predictionStats';
import { UserPicks } from '../lib/predictionStats';
import { ActualResult } from '../types';

function makeUser(id: string, name: string, picks: UserPicks['picks']): UserPicks {
  return { userId: id, displayName: name, picks };
}

describe('tournamentReview', () => {
  const results: Record<string, ActualResult> = {
    'g-a-1': { matchId: 'g-a-1', homeScore: 2, awayScore: 1 }
  };
  const matches = getMatches({}, results);
  const userPicks: UserPicks[] = [
    makeUser('u1', 'Alice', {
      'g-a-1': { matchId: 'g-a-1', homeScore: 2, awayScore: 1 }
    }),
    makeUser('u2', 'Bob', {
      'g-a-1': { matchId: 'g-a-1', homeScore: 1, awayScore: 1 }
    })
  ];

  it('buildPointsTimeline returns group phase when results exist', () => {
    const timeline = buildPointsTimeline(userPicks, results, matches);
    expect(timeline.length).toBeGreaterThan(0);
    expect(timeline[0].phase).toBe('GROUP');
    expect(timeline[0].players[0].cumulativePoints).toBeGreaterThan(0);
  });

  it('buildPlayerPerformanceCards ranks players', () => {
    const cards = buildPlayerPerformanceCards(userPicks, results, matches, {
      revealNames: true
    });
    expect(cards).toHaveLength(2);
    expect(cards[0].rank).toBe(1);
    expect(cards[0].exactScores).toBeGreaterThanOrEqual(cards[1].exactScores);
  });

  it('buildGroupPerformanceCards returns all groups', () => {
    const groupConsensus = computeGroupConsensus(userPicks, true);
    const cards = buildGroupPerformanceCards(groupConsensus, userPicks, results, matches);
    expect(cards.length).toBe(12);
  });

  it('computeReviewFacts returns up to 10 facts', () => {
    const groupConsensus = computeGroupConsensus(userPicks, true);
    const facts = computeReviewFacts(userPicks, results, matches, groupConsensus);
    expect(facts.length).toBeGreaterThan(0);
    expect(facts.length).toBeLessThanOrEqual(10);
    expect(facts.some((f) => f.id === 'points-leader')).toBe(true);
  });
});
