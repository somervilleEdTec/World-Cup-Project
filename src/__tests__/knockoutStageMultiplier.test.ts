import { describe, expect, it } from 'vitest';
import { computeMatchPoints } from '../lib/matchScoring';
import {
  knockoutStageHeading,
  knockoutStagePointsMultiplier,
  maxMatchPointsForStage,
  multiplierExtraPointsForStage,
  scaledMatchPointsForStage
} from '../lib/knockoutStageMultiplier';

describe('knockoutStagePointsMultiplier', () => {
  it('returns 1× for early rounds and group', () => {
    expect(knockoutStagePointsMultiplier('GROUP')).toBe(1);
    expect(knockoutStagePointsMultiplier('R32')).toBe(1);
    expect(knockoutStagePointsMultiplier('R16')).toBe(1);
  });

  it('formats stage heading with multiplier', () => {
    expect(knockoutStageHeading('QF')).toBe('Quarter-final (1.5× points)');
    expect(knockoutStageHeading('R32')).toBe('R32');
  });

  it('returns late-round multipliers', () => {
    expect(knockoutStagePointsMultiplier('QF')).toBe(1.5);
    expect(knockoutStagePointsMultiplier('SF')).toBe(2);
    expect(knockoutStagePointsMultiplier('THIRD_PLACE')).toBe(2);
    expect(knockoutStagePointsMultiplier('FINAL')).toBe(3);
  });
});

describe('maxMatchPointsForStage', () => {
  it('returns 6 for group and early knockout rounds', () => {
    expect(maxMatchPointsForStage('GROUP')).toBe(6);
    expect(maxMatchPointsForStage('R32')).toBe(6);
    expect(maxMatchPointsForStage('R16')).toBe(6);
  });

  it('returns scaled thresholds for late knockout rounds', () => {
    expect(maxMatchPointsForStage('QF')).toBe(9);
    expect(maxMatchPointsForStage('SF')).toBe(12);
    expect(maxMatchPointsForStage('THIRD_PLACE')).toBe(12);
    expect(maxMatchPointsForStage('FINAL')).toBe(18);
  });
});

describe('scaled match points', () => {
  it('scales QF exact to 9 points (3+6)', () => {
    expect(scaledMatchPointsForStage('QF', { correctResult: true, exactScore: true }).total).toBe(
      9
    );
  });

  it('scales SF result-only to 4 points', () => {
    expect(scaledMatchPointsForStage('SF', { correctResult: true, exactScore: false }).total).toBe(
      4
    );
  });

  it('scales final exact to 18 points (6+12)', () => {
    expect(
      scaledMatchPointsForStage('FINAL', { correctResult: true, exactScore: true }).total
    ).toBe(18);
  });
});

describe('multiplierExtraPointsForStage', () => {
  it('returns 0 for 1× stages', () => {
    expect(
      multiplierExtraPointsForStage('GROUP', { correctResult: true, exactScore: true })
    ).toBe(0);
    expect(
      multiplierExtraPointsForStage('R32', { correctResult: true, exactScore: false })
    ).toBe(0);
  });

  it('returns extra points only beyond the 1× base', () => {
    expect(
      multiplierExtraPointsForStage('QF', { correctResult: true, exactScore: true })
    ).toBe(3);
    expect(
      multiplierExtraPointsForStage('SF', { correctResult: true, exactScore: false })
    ).toBe(2);
    expect(
      multiplierExtraPointsForStage('FINAL', { correctResult: true, exactScore: true })
    ).toBe(12);
  });
});

describe('computeMatchPoints with stage', () => {
  const exactPick = { matchId: 'final', homeScore: 2, awayScore: 1 };
  const exactActual = { matchId: 'final', homeScore: 2, awayScore: 1 };
  const finalMatch = { homeTeamId: 'mexico', awayTeamId: 'canada' };

  it('awards 6 for group-stage exact', () => {
    expect(computeMatchPoints(exactPick, exactActual, 'GROUP')).toBe(6);
  });

  it('awards 18 for final exact at 3× when advancer matches', () => {
    expect(computeMatchPoints(exactPick, exactActual, 'FINAL', finalMatch)).toBe(18);
  });
});
