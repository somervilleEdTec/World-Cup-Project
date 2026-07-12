import { teams } from '../data/tournament';
import { deriveFinalPlacings } from './bracketEngine';
import { classifyPickAccuracy, computeMatchPoints } from './matchScoring';
import { picksFromActuals } from './pickUtils';
import {
  GroupConsensusItem,
  pickKey,
  UserPicks
} from './predictionStats';
import { computeGroupPositions } from './groupStandings';
import { rankPlayersForStats } from './leagueImpact';
import { computeScore } from './tournamentLogic';
import {
  ActualResult,
  GroupPerformanceCard,
  Match,
  PlayerPerformanceCard,
  PointsTimelineEntry,
  ReviewFact,
  Stage
} from '../types';

const PHASE_ORDER: Array<{ key: string; label: string; stages: Stage[] }> = [
  { key: 'GROUP', label: 'Group stage', stages: ['GROUP'] },
  { key: 'R32', label: 'Round of 32', stages: ['R32'] },
  { key: 'R16', label: 'Round of 16', stages: ['R16'] },
  { key: 'QF', label: 'Quarter-finals', stages: ['QF'] },
  { key: 'SF', label: 'Semi-finals', stages: ['SF'] },
  { key: 'THIRD', label: 'Third place', stages: ['THIRD_PLACE'] },
  { key: 'FINAL', label: 'Final', stages: ['FINAL'] }
];

function phaseForStage(stage: Stage): string {
  return PHASE_ORDER.find((p) => p.stages.includes(stage))?.key ?? stage;
}

void phaseForStage;

export function buildPointsTimeline(
  userPicks: UserPicks[],
  results: Record<string, ActualResult>,
  matches: Match[]
): PointsTimelineEntry[] {
  const finalPlacings = deriveFinalPlacings(picksFromActuals(results), results);
  const matchesById = Object.fromEntries(matches.map((m) => [m.id, m]));
  const entries: PointsTimelineEntry[] = [];

  for (let phaseIndex = 0; phaseIndex < PHASE_ORDER.length; phaseIndex += 1) {
    const phasesSoFar = PHASE_ORDER.slice(0, phaseIndex + 1).flatMap((p) => p.stages);
    const truncatedResults: Record<string, ActualResult> = {};
    for (const [matchId, actual] of Object.entries(results)) {
      const stage = matchesById[matchId]?.stage;
      if (stage && phasesSoFar.includes(stage)) {
        truncatedResults[matchId] = actual;
      }
    }
    if (Object.keys(truncatedResults).length === 0) continue;

    const phase = PHASE_ORDER[phaseIndex];
    const players = userPicks
      .map((user) => ({
        userId: user.userId,
        name: user.displayName,
        cumulativePoints: computeScore(user.picks, truncatedResults, user.bonus, finalPlacings).points
      }))
      .sort((a, b) => b.cumulativePoints - a.cumulativePoints)
      .slice(0, 5);

    entries.push({ phase: phase.key, label: phase.label, players });
  }

  return entries;
}

export function buildPlayerPerformanceCards(
  userPicks: UserPicks[],
  results: Record<string, ActualResult>,
  matches: Match[],
  options: { revealNames: boolean; currentUserId?: string }
): PlayerPerformanceCard[] {
  const ranked = rankPlayersForStats(userPicks, results);
  const rankByUser = new Map(ranked.map((p, i) => [p.userId, i + 1]));
  const matchesById = Object.fromEntries(matches.map((m) => [m.id, m]));
  const doneIds = new Set(Object.keys(results));

  return userPicks.map((user) => {
    const summary = computeScore(
      user.picks,
      results,
      user.bonus,
      deriveFinalPlacings(picksFromActuals(results), results)
    );

    let completed = 0;
    let correctResults = 0;
    let exactScores = 0;
    let bestSingle = 0;

    for (const matchId of doneIds) {
      const pick = user.picks[matchId];
      const actual = results[matchId];
      const match = matchesById[matchId];
      if (!pick || !actual || pick.homeScore < 0) continue;
      completed += 1;
      const accuracy = classifyPickAccuracy(pick, actual, {
        stage: match?.stage ?? 'GROUP',
        match
      });
      if (accuracy === 'exact') exactScores += 1;
      if (accuracy === 'exact' || accuracy === 'result') correctResults += 1;
      const pts = computeMatchPoints(pick, actual, match?.stage ?? 'GROUP', match) ?? 0;
      if (pts > bestSingle) bestSingle = pts;
    }

    const hidden = !options.revealNames && user.userId !== options.currentUserId;

    return {
      userId: user.userId,
      name: hidden ? 'Hidden' : user.displayName,
      rank: rankByUser.get(user.userId) ?? 0,
      points: summary.points,
      correctResultPct: completed > 0 ? Math.round((correctResults / completed) * 100) : 0,
      exactScorePct: completed > 0 ? Math.round((exactScores / completed) * 100) : 0,
      exactScores: summary.exactScores,
      correctResults: summary.correctResults,
      groupPositionPoints: summary.groupPositionPoints,
      bonusPoints: summary.bonusPoints,
      multiplierBonusPoints: summary.multiplierBonusPoints,
      completedMatches: completed,
      bestSingleMatchPoints: bestSingle,
      hidden,
      isCurrentUser: user.userId === options.currentUserId
    };
  }).sort((a, b) => a.rank - b.rank);
}

export function buildGroupPerformanceCards(
  groupConsensus: GroupConsensusItem[],
  userPicks: UserPicks[],
  results: Record<string, ActualResult>,
  matches: Match[]
): GroupPerformanceCard[] {
  const actualPicks = picksFromActuals(results);

  return groupConsensus.map((group) => {
    const groupMatchIds = matches.filter((m) => m.group === group.groupId).map((m) => m.id);
    const groupComplete = groupMatchIds.every((id) => results[id] !== undefined);

    let leaderCorrect = 0;
    let leaderTotal = 0;
    let totalCr = 0;
    let totalMatches = 0;

    if (groupComplete) {
      const actualPositions = computeGroupPositions(group.groupId, actualPicks);
      const actualLeader = actualPositions[0];
      for (const user of userPicks) {
        const predicted = computeGroupPositions(group.groupId, user.picks);
        leaderTotal += 1;
        if (predicted[0] === actualLeader) leaderCorrect += 1;
      }

      for (const matchId of groupMatchIds) {
        const match = matches.find((m) => m.id === matchId);
        const actual = results[matchId];
        if (!match || !actual) continue;
        for (const user of userPicks) {
          const pick = user.picks[matchId];
          if (!pick || pick.homeScore < 0) continue;
          totalMatches += 1;
          const accuracy = classifyPickAccuracy(pick, actual, { stage: 'GROUP', match });
          if (accuracy === 'exact' || accuracy === 'result') totalCr += 1;
        }
      }
    }

    return {
      groupId: group.groupId,
      modalPct: group.modalPct,
      distinctWinners: group.distinctWinners,
      predictedLeaderCorrect: leaderCorrect,
      predictedLeaderTotal: leaderTotal,
      avgCorrectResultPct:
        totalMatches > 0 ? Math.round((totalCr / totalMatches) * 100) : 0
    };
  });
}

function countUniquePicks(userPicks: UserPicks[], matches: Match[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const user of userPicks) {
    let unique = 0;
    for (const match of matches) {
      const pick = user.picks[match.id];
      if (!pick || pick.homeScore < 0) continue;
      const key = `${match.id}:${pickKey(pick, match.stage, match)}`;
      const pickCounts = counts.get(key) ?? 0;
      if (pickCounts === 0) {
        const allSame = userPicks.filter((u) => {
          const p = u.picks[match.id];
          return p && pickKey(p, match.stage, match) === pickKey(pick, match.stage, match);
        }).length;
        if (allSame === 1) unique += 1;
      }
    }
    counts.set(user.userId, unique);
  }
  return counts;
}

export function computeReviewFacts(
  userPicks: UserPicks[],
  results: Record<string, ActualResult>,
  matches: Match[],
  groupConsensus: GroupConsensusItem[]
): ReviewFact[] {
  const facts: ReviewFact[] = [];
  const ranked = rankPlayersForStats(userPicks, results);
  const finalPlacings = deriveFinalPlacings(picksFromActuals(results), results);
  const matchesById = Object.fromEntries(matches.map((m) => [m.id, m]));
  const doneIds = Object.keys(results);

  if (ranked.length >= 1) {
    const leader = ranked[0];
    const gap = ranked.length >= 2 ? leader.points - ranked[1].points : 0;
    facts.push({
      id: 'points-leader',
      icon: '👑',
      title: 'Points leader',
      text:
        ranked.length >= 2
          ? `${leader.name} leads on ${leader.points} pts — ${gap} ahead of ${ranked[1].name}.`
          : `${leader.name} leads on ${leader.points} pts.`,
      highlightPlayer: leader.name,
      highlightValue: String(leader.points)
    });
  }

  const minMatches = 5;
  const withEnough = userPicks
    .map((user) => {
      const summary = computeScore(user.picks, results, user.bonus, finalPlacings);
      let completed = 0;
      let exact = 0;
      for (const id of doneIds) {
        const pick = user.picks[id];
        const actual = results[id];
        const match = matchesById[id];
        if (!pick || !actual || pick.homeScore < 0) continue;
        completed += 1;
        if (classifyPickAccuracy(pick, actual, { stage: match?.stage ?? 'GROUP', match }) === 'exact') {
          exact += 1;
        }
      }
      return { user, pct: completed >= minMatches ? (exact / completed) * 100 : -1, completed };
    })
    .filter((x) => x.pct >= 0)
    .sort((a, b) => b.pct - a.pct);

  if (withEnough.length > 0) {
    const top = withEnough[0];
    facts.push({
      id: 'sharpshooter',
      icon: '🎯',
      title: 'Sharpshooter',
      text: `${top.user.displayName} has the best exact-score rate (${Math.round(top.pct)}% over ${top.completed} matches).`,
      highlightPlayer: top.user.displayName
    });
  }

  const crRates = userPicks
    .map((user) => {
      let completed = 0;
      let cr = 0;
      for (const id of doneIds) {
        const pick = user.picks[id];
        const actual = results[id];
        const match = matchesById[id];
        if (!pick || !actual || pick.homeScore < 0) continue;
        completed += 1;
        const acc = classifyPickAccuracy(pick, actual, { stage: match?.stage ?? 'GROUP', match });
        if (acc === 'exact' || acc === 'result') cr += 1;
      }
      return { user, pct: completed >= minMatches ? (cr / completed) * 100 : -1, completed };
    })
    .filter((x) => x.pct >= 0)
    .sort((a, b) => b.pct - a.pct);

  if (crRates.length > 0) {
    facts.push({
      id: 'result-machine',
      icon: '✅',
      title: 'Result machine',
      text: `${crRates[0].user.displayName} picks the right outcome most often (${Math.round(crRates[0].pct)}%).`,
      highlightPlayer: crRates[0].user.displayName
    });
  }

  const gpLeaders = userPicks
    .map((user) => ({
      user,
      gp: computeScore(user.picks, results, user.bonus, finalPlacings).exactGroupPositions
    }))
    .sort((a, b) => b.gp - a.gp);
  if (gpLeaders[0]?.gp > 0) {
    facts.push({
      id: 'group-genius',
      icon: '🧩',
      title: 'Group genius',
      text: `${gpLeaders[0].user.displayName} nailed ${gpLeaders[0].gp} exact group positions.`,
      highlightPlayer: gpLeaders[0].user.displayName
    });
  }

  const koLeaders = userPicks
    .map((user) => ({
      user,
      bp: computeScore(user.picks, results, user.bonus, finalPlacings).multiplierBonusPoints
    }))
    .sort((a, b) => b.bp - a.bp);
  if (koLeaders[0]?.bp > 0) {
    facts.push({
      id: 'knockout-king',
      icon: '⚡',
      title: 'Knockout king',
      text: `${koLeaders[0].user.displayName} earned the most knockout multiplier bonus (${koLeaders[0].bp} BP).`,
      highlightPlayer: koLeaders[0].user.displayName
    });
  }

  const tpLeaders = userPicks
    .map((user) => ({
      user,
      tp: computeScore(user.picks, results, user.bonus, finalPlacings).bonusPoints
    }))
    .sort((a, b) => b.tp - a.tp);
  if (tpLeaders[0]?.tp > 0) {
    facts.push({
      id: 'podium-prophet',
      icon: '🏆',
      title: 'Podium prophet',
      text: `${tpLeaders[0].user.displayName} leads tournament bonus points (${tpLeaders[0].tp} TP).`,
      highlightPlayer: tpLeaders[0].user.displayName
    });
  }

  let bestHaul = { name: '', pts: 0, matchLabel: '' };
  for (const user of userPicks) {
    for (const id of doneIds) {
      const pick = user.picks[id];
      const actual = results[id];
      const match = matchesById[id];
      if (!pick || !actual || pick.homeScore < 0 || !match) continue;
      const pts = computeMatchPoints(pick, actual, match.stage, match) ?? 0;
      if (pts > bestHaul.pts) {
        const home = teams.find((t) => t.id === match.homeTeamId);
        const away = teams.find((t) => t.id === match.awayTeamId);
        bestHaul = {
          name: user.displayName,
          pts,
          matchLabel: `${home?.name ?? match.homeTeamId} vs ${away?.name ?? match.awayTeamId}`
        };
      }
    }
  }
  if (bestHaul.pts > 0) {
    facts.push({
      id: 'biggest-haul',
      icon: '💥',
      title: 'Biggest single-match haul',
      text: `${bestHaul.name} scored ${bestHaul.pts} pts from ${bestHaul.matchLabel}.`,
      highlightPlayer: bestHaul.name,
      highlightValue: String(bestHaul.pts)
    });
  }

  if (ranked.length >= 2) {
    let minGap = ranked[0].points - ranked[1].points;
    let pair = `${ranked[0].name} & ${ranked[1].name}`;
    for (let i = 1; i < ranked.length - 1; i += 1) {
      const gap = ranked[i].points - ranked[i + 1].points;
      if (gap < minGap) {
        minGap = gap;
        pair = `${ranked[i].name} & ${ranked[i + 1].name}`;
      }
    }
    facts.push({
      id: 'tightest-race',
      icon: '🤏',
      title: 'Tightest race',
      text: `Only ${minGap} pt${minGap === 1 ? '' : 's'} separate ${pair}.`,
      highlightValue: String(minGap)
    });
  }

  const consensus = [...groupConsensus].sort((a, b) => b.modalPct - a.modalPct)[0];
  if (consensus) {
    facts.push({
      id: 'strongest-consensus',
      icon: '📊',
      title: 'Strongest consensus',
      text: `Group ${consensus.groupId} — ${consensus.modalPct}% of players predicted the same full standings order.`,
      highlightValue: `${consensus.modalPct}%`
    });
  }

  const uniqueCounts = countUniquePicks(userPicks, matches);
  const loneWolf = [...uniqueCounts.entries()]
    .map(([userId, count]) => ({
      user: userPicks.find((u) => u.userId === userId)!,
      count
    }))
    .sort((a, b) => b.count - a.count)[0];
  if (loneWolf && loneWolf.count > 0) {
    facts.push({
      id: 'lone-wolf',
      icon: '🦄',
      title: 'Lone wolf',
      text: `${loneWolf.user.displayName} made ${loneWolf.count} unique scoreline prediction${loneWolf.count === 1 ? '' : 's'} no one else chose.`,
      highlightPlayer: loneWolf.user.displayName
    });
  }

  return facts.slice(0, 10);
}
