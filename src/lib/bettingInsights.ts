import { teams } from '../data/tournament';
import { advancingTeamId, classifyPickAccuracy } from './matchScoring';
import {
  advanceOutcomeFromTeam,
  impliedExactScoreProbability,
  impliedOddsForMatch,
  ImpliedOutcome,
  ImpliedProbabilitySet,
  oneXTwoFromScores
} from './impliedOdds';
import { UserPicks } from './predictionStats';
import {
  ActualResult,
  BeatTheBookiesRow,
  Match,
  Pick,
  ReviewFact,
  Stage,
  StreakHighlight,
  StreakMatchDetail
} from '../types';

function matchLabel(match: Match): string {
  const home = teams.find((t) => t.id === match.homeTeamId);
  const away = teams.find((t) => t.id === match.awayTeamId);
  return `${home?.name ?? match.homeTeamId} vs ${away?.name ?? match.awayTeamId}`;
}

function pickOutcome(
  pick: { homeScore: number; awayScore: number; progressingTeamId?: string },
  match: Match,
  stage: Stage
): ImpliedOutcome | null {
  if (stage === 'GROUP') {
    return oneXTwoFromScores(pick.homeScore, pick.awayScore);
  }
  return advanceOutcomeFromTeam(match.homeTeamId, match.awayTeamId, advancingTeamId(match, pick));
}

function actualOutcome(actual: ActualResult, match: Match, stage: Stage): ImpliedOutcome | null {
  if (stage === 'GROUP') {
    return oneXTwoFromScores(actual.homeScore, actual.awayScore);
  }
  return advanceOutcomeFromTeam(
    match.homeTeamId,
    match.awayTeamId,
    advancingTeamId(match, actual)
  );
}

function probabilityForOutcome(odds: ImpliedProbabilitySet, outcome: ImpliedOutcome): number {
  return odds.probabilities[outcome as keyof typeof odds.probabilities] ?? MIN_PROB_FALLBACK;
}

const MIN_MATCHES_BEAT_BOOKIES = 5;
const MIN_RESULT_STREAK_LENGTH = 3;
const MIN_EXACT_STREAK_LENGTH = 2;
const TOP_STREAK_COUNT = 5;
const MIN_PROB_FALLBACK = 0.04;

function isCorrectResult(pick: Pick, actual: ActualResult, match: Match, stage: Stage): boolean {
  const accuracy = classifyPickAccuracy(pick, actual, { stage, match });
  return accuracy === 'exact' || accuracy === 'result';
}

function isExactScore(pick: Pick, actual: ActualResult, match: Match, stage: Stage): boolean {
  return classifyPickAccuracy(pick, actual, { stage, match }) === 'exact';
}

export function buildBeatTheBookies(
  userPicks: UserPicks[],
  results: Record<string, ActualResult>,
  matches: Match[],
  options: { revealNames: boolean; currentUserId?: string }
): BeatTheBookiesRow[] {
  const matchesById = Object.fromEntries(matches.map((m) => [m.id, m]));
  const doneIds = Object.keys(results);

  return userPicks
    .map((user) => {
      let impliedSum = 0;
      let hits = 0;
      let count = 0;
      let underdogHits = 0;
      let underdogPicks = 0;

      for (const matchId of doneIds) {
        const pick = user.picks[matchId];
        const actual = results[matchId];
        const match = matchesById[matchId];
        if (!pick || !actual || !match || pick.homeScore < 0) continue;

        const stage = match.stage;
        const chosen = pickOutcome(pick, match, stage);
        if (!chosen) continue;

        const odds = impliedOddsForMatch(match.homeTeamId, match.awayTeamId, stage);
        const implied = probabilityForOutcome(odds, chosen);
        const correct = isCorrectResult(pick, actual, match, stage);
        const isUnderdog = chosen !== odds.favorite;

        count += 1;
        impliedSum += implied;
        if (correct) hits += 1;
        if (isUnderdog) {
          underdogPicks += 1;
          if (correct) underdogHits += 1;
        }
      }

      const hidden = !options.revealNames && user.userId !== options.currentUserId;
      const impliedBaselinePct = count > 0 ? Math.round((impliedSum / count) * 1000) / 10 : 0;
      const actualHitPct = count > 0 ? Math.round((hits / count) * 1000) / 10 : 0;

      return {
        userId: user.userId,
        name: hidden ? 'Hidden' : user.displayName,
        matches: count,
        impliedBaselinePct,
        actualHitPct,
        edgePp: Math.round((actualHitPct - impliedBaselinePct) * 10) / 10,
        underdogHits,
        underdogPicks,
        hidden,
        isCurrentUser: user.userId === options.currentUserId
      };
    })
    .filter((row) => row.matches >= MIN_MATCHES_BEAT_BOOKIES)
    .sort((a, b) => b.edgePp - a.edgePp || b.underdogHits - a.underdogHits);
}

interface InternalStreak {
  userId: string;
  name: string;
  length: number;
  kind: 'result' | 'exact';
  matches: StreakMatchDetail[];
  combinedImpliedProb: number;
  hidden: boolean;
  isCurrentUser: boolean;
}

function streakOddsForMatch(
  match: Match,
  actual: ActualResult,
  mode: 'result' | 'exact'
): { implied: number; decimal: number; scoreline?: string } | null {
  const stage = match.stage;
  if (mode === 'exact') {
    const exact = impliedExactScoreProbability(
      match.homeTeamId,
      match.awayTeamId,
      actual.homeScore,
      actual.awayScore
    );
    return {
      implied: exact.probability,
      decimal: exact.decimal,
      scoreline: `${actual.homeScore}-${actual.awayScore}`
    };
  }

  const resolved = actualOutcome(actual, match, stage);
  if (!resolved) return null;
  const odds = impliedOddsForMatch(match.homeTeamId, match.awayTeamId, stage);
  const implied = probabilityForOutcome(odds, resolved);
  return {
    implied,
    decimal: odds.decimals[resolved] ?? 1 / MIN_PROB_FALLBACK
  };
}

function buildTopStreaksForMode(
  userPicks: UserPicks[],
  results: Record<string, ActualResult>,
  matches: Match[],
  options: { revealNames: boolean; currentUserId?: string },
  mode: 'result' | 'exact',
  minLength: number
): StreakHighlight[] {
  const completed = matches
    .filter((m) => results[m.id])
    .sort((a, b) => a.kickoff.localeCompare(b.kickoff));

  const bestByUser: InternalStreak[] = [];

  for (const user of userPicks) {
    const hidden = !options.revealNames && user.userId !== options.currentUserId;
    let currentMatches: StreakMatchDetail[] = [];
    let currentProb = 1;
    let best: InternalStreak | null = null;

    const flush = () => {
      if (currentMatches.length >= minLength) {
        const candidate: InternalStreak = {
          userId: user.userId,
          name: hidden ? 'Hidden' : user.displayName,
          length: currentMatches.length,
          kind: mode,
          matches: [...currentMatches],
          combinedImpliedProb: currentProb,
          hidden,
          isCurrentUser: user.userId === options.currentUserId
        };
        if (
          !best ||
          candidate.length > best.length ||
          (candidate.length === best.length && candidate.combinedImpliedProb < best.combinedImpliedProb)
        ) {
          best = candidate;
        }
      }
      currentMatches = [];
      currentProb = 1;
    };

    for (const match of completed) {
      const pick = user.picks[match.id];
      const actual = results[match.id];
      if (!pick || !actual || pick.homeScore < 0) {
        flush();
        continue;
      }

      const stage = match.stage;
      const hit = mode === 'exact' ? isExactScore(pick, actual, match, stage) : isCorrectResult(pick, actual, match, stage);
      if (!hit) {
        flush();
        continue;
      }

      const odds = streakOddsForMatch(match, actual, mode);
      if (!odds) {
        flush();
        continue;
      }

      currentMatches.push({
        matchId: match.id,
        label: matchLabel(match),
        outcomeOdds: Math.round(odds.decimal * 100) / 100,
        impliedPct: Math.round(odds.implied * 1000) / 10,
        scoreline: odds.scoreline
      });
      currentProb *= odds.implied;
    }

    flush();
    if (best) bestByUser.push(best);
  }

  return bestByUser
    .sort((a, b) => b.length - a.length || a.combinedImpliedProb - b.combinedImpliedProb)
    .slice(0, TOP_STREAK_COUNT)
    .map((streak) => ({
      userId: streak.userId,
      name: streak.name,
      length: streak.length,
      kind: streak.kind,
      matches: streak.matches,
      combinedImpliedPct: Math.round(streak.combinedImpliedProb * 1000) / 10,
      oneInN: Math.max(1, Math.round(1 / streak.combinedImpliedProb)),
      hidden: streak.hidden,
      isCurrentUser: streak.isCurrentUser
    }));
}

export function buildTopStreaks(
  userPicks: UserPicks[],
  results: Record<string, ActualResult>,
  matches: Match[],
  options: { revealNames: boolean; currentUserId?: string }
): StreakHighlight[] {
  return buildTopStreaksForMode(
    userPicks,
    results,
    matches,
    options,
    'result',
    MIN_RESULT_STREAK_LENGTH
  );
}

export function buildTopExactScoreStreaks(
  userPicks: UserPicks[],
  results: Record<string, ActualResult>,
  matches: Match[],
  options: { revealNames: boolean; currentUserId?: string }
): StreakHighlight[] {
  return buildTopStreaksForMode(
    userPicks,
    results,
    matches,
    options,
    'exact',
    MIN_EXACT_STREAK_LENGTH
  );
}

export function buildBettingFacts(
  beatTheBookies: BeatTheBookiesRow[],
  streaks: StreakHighlight[],
  exactScoreStreaks: StreakHighlight[] = []
): ReviewFact[] {
  const facts: ReviewFact[] = [];

  const topEdge = beatTheBookies[0];
  if (topEdge && topEdge.edgePp > 0) {
    facts.push({
      id: 'beat-the-bookies',
      icon: '🎲',
      title: 'Beat the bookies',
      text: `${topEdge.name} is +${topEdge.edgePp}pp vs FIFA-implied odds (${topEdge.matches} matches).`,
      highlightPlayer: topEdge.name,
      highlightValue: `+${topEdge.edgePp}pp`
    });
  }

  const topStreak = streaks[0];
  if (topStreak) {
    facts.push({
      id: 'hot-streak',
      icon: '🔥',
      title: 'Hot streak',
      text: `${topStreak.name} nailed ${topStreak.length} results in a row — roughly 1 in ${topStreak.oneInN} by the odds.`,
      highlightPlayer: topStreak.name,
      highlightValue: String(topStreak.length)
    });
  }

  const topExact = exactScoreStreaks[0];
  if (topExact && topExact.length >= MIN_EXACT_STREAK_LENGTH) {
    facts.push({
      id: 'exact-score-streak',
      icon: '🎯',
      title: 'Exact score streak',
      text: `${topExact.name} called ${topExact.length} exact scorelines in a row — roughly 1 in ${topExact.oneInN} by the odds.`,
      highlightPlayer: topExact.name,
      highlightValue: String(topExact.length)
    });
  }

  return facts;
}
