import { deriveFinalPlacings } from './bracketEngine';
import { maxMatchPointsForStage } from './knockoutStageMultiplier';
import { classifyPickAccuracy, computeMatchPoints } from './matchScoring';
import { formatScorelineLabel, pickKey, UserPicks } from './predictionStats';
import { picksFromActuals } from './pickUtils';
import { rankPlayersForStats } from './leagueImpact';
import { sortMatchesByKickoff } from './upcomingFixtures';
import { committedBonusPickFromUser } from './tournamentBonus';
import { computeScore } from './tournamentLogic';
import { isTournamentFinalComplete } from './tieBreakCoinFlip';
import {
  ActualResult,
  Match,
  Pick,
  RoadClinchStatus,
  RoadPathFixture,
  RoadPathNode,
  RoadPlayerSummary,
  RoadToFinalDetail,
  TournamentBonusPick
} from '../types';

function pickToActual(pick: Pick): ActualResult {
  return {
    matchId: pick.matchId,
    homeScore: pick.homeScore,
    awayScore: pick.awayScore,
    progressingTeamId: pick.progressingTeamId
  };
}

export function projectedResultsForUser(
  user: UserPicks,
  actuals: Record<string, ActualResult>,
  matches: Match[]
): Record<string, ActualResult> {
  const merged = { ...actuals };
  for (const match of matches) {
    if (merged[match.id]) continue;
    const pick = user.picks[match.id];
    if (!pick || pick.homeScore < 0) continue;
    merged[match.id] = pickToActual({ ...pick, matchId: match.id });
  }
  return merged;
}

function formatPickLabel(match: Match, pick: Pick): string {
  return formatScorelineLabel(pickKey({ ...pick, matchId: match.id }, match.stage, match));
}

function bonusPotential(
  bonus: TournamentBonusPick | undefined,
  placings: TournamentBonusPick | undefined
): number {
  if (!bonus || !placings) return 0;
  let pts = 0;
  if (bonus.winnerTeamId === placings.winnerTeamId) pts += 6;
  if (bonus.runnerUpTeamId === placings.runnerUpTeamId) pts += 5;
  if (bonus.thirdTeamId === placings.thirdTeamId) pts += 4;
  if (bonus.fourthTeamId === placings.fourthTeamId) pts += 3;
  return pts;
}

function rankOf(userId: string, ranked: ReturnType<typeof rankPlayersForStats>): number {
  const idx = ranked.findIndex((p) => p.userId === userId);
  return idx >= 0 ? idx + 1 : ranked.length + 1;
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}

function computeStatus(
  userId: string,
  currentRank: number,
  projectedRank: number,
  userPicks: UserPicks[],
  actuals: Record<string, ActualResult>,
  matches: Match[],
  tournamentComplete: boolean
): { status: RoadClinchStatus; statusLabel: string } {
  if (tournamentComplete) {
    if (projectedRank === 1) return { status: 'clinched-1st', statusLabel: 'Finished 1st' };
    if (projectedRank === 2) return { status: 'can-finish-2nd', statusLabel: 'Finished 2nd' };
    return { status: 'out-of-top-2', statusLabel: `Finished ${projectedRank}${ordinal(projectedRank)}` };
  }

  if (projectedRank === 1) {
    return { status: 'can-win-1st', statusLabel: currentRank === 1 ? 'On track for 1st' : 'Projected to win' };
  }
  if (projectedRank <= 2) {
    return { status: 'can-finish-2nd', statusLabel: 'In the top-two hunt' };
  }

  const ranked = rankPlayersForStats(userPicks, actuals);
  const second = ranked[1];
  if (second) {
    const userPoints = ranked.find((p) => p.userId === userId)?.points ?? 0;
    const remaining = matches.filter((m) => !actuals[m.id]);
    const maxGain = remaining.reduce((sum, m) => sum + maxMatchPointsForStage(m.stage), 0);
    if (userPoints + maxGain + 18 < second.points) {
      return { status: 'out-of-top-2', statusLabel: 'Needs a miracle for top 2' };
    }
  }

  return { status: 'projected-other', statusLabel: `Projected ${projectedRank}${ordinal(projectedRank)}` };
}

function waveLabel(matches: Match[]): string {
  if (matches.length === 1) {
    const m = matches[0];
    return m.group ? `Group ${m.group}` : m.stage.replace('_', ' ');
  }
  return [...new Set(matches.map((m) => m.stage))].join(' · ');
}

function buildPathNodes(
  user: UserPicks,
  allUsers: UserPicks[],
  actuals: Record<string, ActualResult>,
  matches: Match[]
): RoadPathNode[] {
  const sorted = sortMatchesByKickoff(matches);
  const kickoffs = [...new Set(sorted.map((m) => m.kickoff))].sort();
  const nodes: RoadPathNode[] = [];
  let waveIndex = 0;
  let prevPoints = 0;

  for (const kickoff of kickoffs) {
    const waveMatches = sorted.filter((m) => m.kickoff === kickoff);
    const sliceResults: Record<string, ActualResult> = { ...actuals };
    for (const m of sorted) {
      if (m.kickoff > kickoff) continue;
      if (sliceResults[m.id]) continue;
      const pick = user.picks[m.id];
      if (pick && pick.homeScore >= 0) sliceResults[m.id] = pickToActual({ ...pick, matchId: m.id });
    }

    const fixtures: RoadPathFixture[] = waveMatches.map((match) => {
      const pick = user.picks[match.id];
      const actual = actuals[match.id];
      const completed = Boolean(actual);
      const pickLabel =
        pick && pick.homeScore >= 0 ? formatPickLabel(match, pick) : 'No prediction';
      let pointsEarned: number | undefined;
      let accuracy: RoadPathFixture['accuracy'];
      if (completed && pick && pick.homeScore >= 0 && actual) {
        pointsEarned = computeMatchPoints(pick, actual, match.stage, match) ?? 0;
        const acc = classifyPickAccuracy(pick, actual, { stage: match.stage, match });
        if (acc === 'exact' || acc === 'result' || acc === 'miss') accuracy = acc;
      }
      return {
        matchId: match.id,
        stage: match.stage,
        group: match.group,
        homeTeamId: match.homeTeamId,
        awayTeamId: match.awayTeamId,
        kickoff: match.kickoff,
        pickLabel,
        pointsEarned,
        pointsPotential: maxMatchPointsForStage(match.stage),
        accuracy,
        completed
      };
    });

    const summary = computeScore(
      user.picks,
      sliceResults,
      user.bonus,
      deriveFinalPlacings(user.picks, sliceResults)
    );

    const rankedAtWave = allUsers
      .map((u) => {
        const res: Record<string, ActualResult> = { ...actuals };
        for (const m of sorted) {
          if (m.kickoff > kickoff) continue;
          if (res[m.id]) continue;
          const pick = u.picks[m.id];
          if (pick && pick.homeScore >= 0) res[m.id] = pickToActual({ ...pick, matchId: m.id });
        }
        return {
          userId: u.userId,
          points: computeScore(u.picks, res, u.bonus, deriveFinalPlacings(u.picks, res)).points
        };
      })
      .sort((a, b) => b.points - a.points);
    const projectedRank =
      rankedAtWave.findIndex((p) => p.userId === user.userId) + 1 || allUsers.length;

    const leader = rankedAtWave[0];
    const rivalWatch =
      leader && leader.userId !== user.userId
        ? {
            name: allUsers.find((u) => u.userId === leader.userId)?.displayName ?? 'Leader',
            gap: leader.points - summary.points,
            rank: 1
          }
        : undefined;

    const hasFinal = waveMatches.some((m) => m.stage === 'FINAL' || m.stage === 'THIRD_PLACE');
    const podiumBonus = hasFinal
      ? bonusPotential(user.bonus, deriveFinalPlacings(user.picks, sliceResults))
      : undefined;

    nodes.push({
      waveIndex,
      kickoff,
      label: waveLabel(waveMatches),
      fixtures,
      cumulativePoints: summary.points,
      projectedRank,
      pointsDelta: summary.points - prevPoints,
      podiumBonus,
      rivalWatch
    });
    prevPoints = summary.points;
    waveIndex += 1;
  }

  return nodes;
}

export function buildRoadToFinal(
  userPicks: UserPicks[],
  actuals: Record<string, ActualResult>,
  matches: Match[],
  selectedUserId: string
): { players: RoadPlayerSummary[]; road: RoadToFinalDetail | null } {
  const tournamentComplete = isTournamentFinalComplete(actuals);
  const currentRanked = rankPlayersForStats(userPicks, actuals);
  const actualPlacings = deriveFinalPlacings(picksFromActuals(actuals), actuals);

  const players: RoadPlayerSummary[] = userPicks
    .map((user) => {
      const projected = projectedResultsForUser(user, actuals, matches);
      const finalPlacings = deriveFinalPlacings(user.picks, projected);
      const currentSummary = computeScore(user.picks, actuals, user.bonus, actualPlacings);
      const projectedSummary = computeScore(user.picks, projected, user.bonus, finalPlacings);
      const projectedRanked = userPicks
        .map((u) => {
          const res = projectedResultsForUser(u, actuals, matches);
          return {
            userId: u.userId,
            points: computeScore(u.picks, res, u.bonus, deriveFinalPlacings(u.picks, res)).points
          };
        })
        .sort((a, b) => b.points - a.points);
      const projectedRank =
        projectedRanked.findIndex((p) => p.userId === user.userId) + 1 || userPicks.length;
      const currentRank = rankOf(user.userId, currentRanked);
      const { status, statusLabel } = computeStatus(
        user.userId,
        currentRank,
        projectedRank,
        userPicks,
        actuals,
        matches,
        tournamentComplete
      );
      return {
        userId: user.userId,
        name: user.displayName,
        currentRank,
        currentPoints: currentSummary.points,
        projectedRank,
        projectedPoints: projectedSummary.points,
        status,
        statusLabel
      };
    })
    .sort((a, b) => a.currentRank - b.currentRank);

  const user = userPicks.find((u) => u.userId === selectedUserId);
  if (!user) return { players, road: null };

  const projected = projectedResultsForUser(user, actuals, matches);
  const finalPlacings = deriveFinalPlacings(user.picks, projected);
  const currentRank = rankOf(user.userId, currentRanked);
  const projectedSummary = computeScore(user.picks, projected, user.bonus, finalPlacings);
  const projectedRanked = userPicks
    .map((u) => {
      const res = projectedResultsForUser(u, actuals, matches);
      return {
        userId: u.userId,
        points: computeScore(u.picks, res, u.bonus, deriveFinalPlacings(u.picks, res)).points
      };
    })
    .sort((a, b) => b.points - a.points);
  const projectedRank =
    projectedRanked.findIndex((p) => p.userId === user.userId) + 1 || userPicks.length;
  const { status, statusLabel } = computeStatus(
    user.userId,
    currentRank,
    projectedRank,
    userPicks,
    actuals,
    matches,
    tournamentComplete
  );

  const bonus = committedBonusPickFromUser(user);
  return {
    players,
    road: {
      userId: user.userId,
      name: user.displayName,
      currentRank,
      currentPoints: computeScore(user.picks, actuals, user.bonus, actualPlacings).points,
      projectedRank,
      projectedPoints: projectedSummary.points,
      status,
      statusLabel,
      bonusProjection: bonus
        ? { potential: bonusPotential(bonus, finalPlacings), committed: bonus }
        : undefined,
      nodes: buildPathNodes(user, userPicks, actuals, matches)
    }
  };
}
