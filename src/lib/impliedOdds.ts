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

function poissonPMF(goals: number, lambda: number): number {
  if (goals < 0) return 0;
  let factorial = 1;
  for (let i = 2; i <= goals; i += 1) factorial *= i;
  return (Math.exp(-lambda) * lambda ** goals) / factorial;
}

function goalRates(homeTeamId: string, awayTeamId: string): { lambdaHome: number; lambdaAway: number } {
  const home = teamStrength(homeTeamId);
  const away = teamStrength(awayTeamId);
  const totalGoals = 2.55;
  const share = home + away;
  return {
    lambdaHome: totalGoals * (home / share) * 1.08,
    lambdaAway: totalGoals * (away / share) * 0.92
  };
}

/** Poisson scoreline probability from FIFA-rank goal rates (free exact-score odds proxy). */
export function impliedExactScoreProbability(
  homeTeamId: string,
  awayTeamId: string,
  homeScore: number,
  awayScore: number
): { probability: number; decimal: number } {
  const cappedHome = Math.min(Math.max(homeScore, 0), 8);
  const cappedAway = Math.min(Math.max(awayScore, 0), 8);
  const { lambdaHome, lambdaAway } = goalRates(homeTeamId, awayTeamId);
  const maxGoals = 8;
  let normalizer = 0;
  for (let home = 0; home <= maxGoals; home += 1) {
    for (let away = 0; away <= maxGoals; away += 1) {
      normalizer += poissonPMF(home, lambdaHome) * poissonPMF(away, lambdaAway);
    }
  }
  const raw =
    poissonPMF(cappedHome, lambdaHome) * poissonPMF(cappedAway, lambdaAway);
  const probability = raw / Math.max(normalizer, 1e-9);
  return {
    probability: Math.max(probability, MIN_PROB),
    decimal: 1 / Math.max(probability, MIN_PROB)
  };
}
