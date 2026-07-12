import { fifaWorldRankTournamentStart2026 } from '../data/fifaWorldRankingTournamentStart2026';
import { Stage } from '../types';

export type OneXTwoOutcome = 'H' | 'D' | 'A';
export type AdvanceOutcome = 'HOME_ADV' | 'AWAY_ADV';
export type ImpliedOutcome = OneXTwoOutcome | AdvanceOutcome;

export interface ImpliedProbabilitySet {
  probabilities: Partial<Record<ImpliedOutcome, number>>;
  decimals: Partial<Record<ImpliedOutcome, number>>;
  favorite: ImpliedOutcome;
  source: 'fifa-implied';
}

const MIN_PROB = 0.04;

function teamStrength(teamId: string): number {
  return 1 / fifaWorldRankTournamentStart2026(teamId);
}

function toDecimals(probabilities: Record<string, number>): Record<string, number> {
  const decimals: Record<string, number> = {};
  for (const [key, prob] of Object.entries(probabilities)) {
    decimals[key] = 1 / Math.max(prob, MIN_PROB);
  }
  return decimals;
}

function favoriteFromProbabilities<T extends string>(probabilities: Record<T, number>): T {
  return (Object.entries(probabilities) as Array<[T, number]>).sort((a, b) => b[1] - a[1])[0][0];
}

/** FIFA-rank implied 1X2 — free baseline, no external API. */
export function impliedOneXTwo(homeTeamId: string, awayTeamId: string): ImpliedProbabilitySet {
  const home = teamStrength(homeTeamId);
  const away = teamStrength(awayTeamId);
  const closeness = Math.min(home, away) / Math.max(home, away);
  const drawProb = 0.26 * (0.55 + 0.45 * closeness);
  const remaining = 1 - drawProb;
  const rawH = remaining * (home / (home + away));
  const rawA = remaining * (away / (home + away));
  const sum = rawH + drawProb + rawA;
  const probabilities: Record<OneXTwoOutcome, number> = {
    H: rawH / sum,
    D: drawProb / sum,
    A: rawA / sum
  };
  const decimals = toDecimals(probabilities) as Record<OneXTwoOutcome, number>;
  return {
    probabilities,
    decimals,
    favorite: favoriteFromProbabilities(probabilities),
    source: 'fifa-implied'
  };
}

/** Knockout advance odds: win + half of draw (pens coin-flip proxy). */
export function impliedAdvance(homeTeamId: string, awayTeamId: string): ImpliedProbabilitySet {
  const oneXTwo = impliedOneXTwo(homeTeamId, awayTeamId);
  const rawHome = (oneXTwo.probabilities.H ?? 0) + (oneXTwo.probabilities.D ?? 0) * 0.5;
  const rawAway = (oneXTwo.probabilities.A ?? 0) + (oneXTwo.probabilities.D ?? 0) * 0.5;
  const sum = rawHome + rawAway;
  const probabilities: Record<AdvanceOutcome, number> = {
    HOME_ADV: rawHome / sum,
    AWAY_ADV: rawAway / sum
  };
  const decimals = toDecimals(probabilities) as Record<AdvanceOutcome, number>;
  return {
    probabilities,
    decimals,
    favorite: favoriteFromProbabilities(probabilities),
    source: 'fifa-implied'
  };
}

export function impliedOddsForMatch(
  homeTeamId: string,
  awayTeamId: string,
  stage: Stage
): ImpliedProbabilitySet {
  return stage === 'GROUP' ? impliedOneXTwo(homeTeamId, awayTeamId) : impliedAdvance(homeTeamId, awayTeamId);
}

export function oneXTwoFromScores(homeScore: number, awayScore: number): OneXTwoOutcome {
  if (homeScore > awayScore) return 'H';
  if (homeScore < awayScore) return 'A';
  return 'D';
}

export function advanceOutcomeFromTeam(
  homeTeamId: string,
  awayTeamId: string,
  advancingTeamId: string | null | undefined
): AdvanceOutcome | null {
  if (!advancingTeamId) return null;
  if (advancingTeamId === homeTeamId) return 'HOME_ADV';
  if (advancingTeamId === awayTeamId) return 'AWAY_ADV';
  return null;
}
