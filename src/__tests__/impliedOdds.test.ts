import { describe, it, expect } from 'vitest';
import { impliedAdvance, impliedExactScoreProbability, impliedOneXTwo, oneXTwoFromScores } from '../lib/impliedOdds';

describe('impliedOdds', () => {
  it('ranks stronger team as favorite in 1X2', () => {
    const odds = impliedOneXTwo('argentina', 'new-zealand');
    expect(odds.favorite).toBe('H');
    expect(odds.probabilities.H!).toBeGreaterThan(odds.probabilities.A!);
    expect(
      (odds.probabilities.H ?? 0) + (odds.probabilities.D ?? 0) + (odds.probabilities.A ?? 0)
    ).toBeCloseTo(1, 5);
  });

  it('raises draw probability when teams are close in rank', () => {
    const close = impliedOneXTwo('uruguay', 'ecuador');
    const wide = impliedOneXTwo('spain', 'new-zealand');
    expect(close.probabilities.D!).toBeGreaterThan(wide.probabilities.D!);
  });

  it('maps scores to 1X2 outcomes', () => {
    expect(oneXTwoFromScores(2, 1)).toBe('H');
    expect(oneXTwoFromScores(1, 1)).toBe('D');
    expect(oneXTwoFromScores(0, 2)).toBe('A');
  });

  it('derives knockout advance favorite from rankings', () => {
    const odds = impliedAdvance('france', 'paraguay');
    expect(odds.favorite).toBe('HOME_ADV');
    expect(odds.probabilities.HOME_ADV! + odds.probabilities.AWAY_ADV!).toBeCloseTo(1, 5);
  });

  it('assigns lower probability to less likely exact scorelines', () => {
    const likely = impliedExactScoreProbability('argentina', 'new-zealand', 2, 0);
    const unlikely = impliedExactScoreProbability('argentina', 'new-zealand', 4, 4);
    expect(likely.probability).toBeGreaterThan(unlikely.probability);
    expect(likely.decimal).toBeLessThan(unlikely.decimal);
  });
});
