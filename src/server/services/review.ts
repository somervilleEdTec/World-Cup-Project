import { getMatches } from '../../lib/matchResolver';
import { computeGroupConsensus, computeMatchConsensus } from '../../lib/predictionStats';
import {
  buildBeatTheBookies,
  buildTopStreaks,
  mergeBettingReviewFacts
} from '../../lib/bettingInsights';
import {
  buildGroupPerformanceCards,
  buildPlayerPerformanceCards,
  computeReviewFacts
} from '../../lib/tournamentReview';
import { canViewOthersPicks, isUpcomingFixture } from '../../lib/comparisonVisibility';
import { shouldLockGroup } from '../../lib/tournamentLogic';
import { getDb } from '../database';
import { getResultsMap } from './leaderboard';
import { loadCompetitionUserPicks } from './competitionPicks';

async function isTournamentGroupPhaseLocked(db: ReturnType<typeof getDb>): Promise<boolean> {
  const row = await db.get<{ locked: number }>(
    `SELECT 1 AS locked FROM prediction_meta WHERE group_locked = 1 LIMIT 1`
  );
  return Boolean(row?.locked);
}

export async function computeReviewStats(nowIso = new Date().toISOString(), currentUserId?: string) {
  const db = getDb();
  const results = await getResultsMap();
  const userPicks = await loadCompetitionUserPicks();
  const matches = getMatches({}, results).filter(
    (m) => m.homeTeamId !== 'tbd' && m.awayTeamId !== 'tbd'
  );

  const dbGroupLocked = await isTournamentGroupPhaseLocked(db);
  const groupPhaseLocked = dbGroupLocked || shouldLockGroup(nowIso);
  const revealNames = groupPhaseLocked;

  const viewableUpcomingMatchIds = new Set(
    matches
      .filter((match) => canViewOthersPicks(match, nowIso, groupPhaseLocked))
      .filter((match) => isUpcomingFixture(match, nowIso, results))
      .map((match) => match.id)
  );

  const matchConsensus = computeMatchConsensus(matches, userPicks, viewableUpcomingMatchIds);
  const groupConsensus = computeGroupConsensus(userPicks, groupPhaseLocked);

  const playerCards = buildPlayerPerformanceCards(userPicks, results, matches, {
    revealNames,
    currentUserId
  });
  const groupCards = buildGroupPerformanceCards(groupConsensus, userPicks, results, matches);
  const baseFacts = computeReviewFacts(userPicks, results, matches, groupConsensus);
  const beatTheBookies = buildBeatTheBookies(userPicks, results, matches, {
    revealNames,
    currentUserId
  });
  const streaks = buildTopStreaks(userPicks, results, matches, {
    revealNames,
    currentUserId
  });
  const facts = mergeBettingReviewFacts(baseFacts, beatTheBookies, streaks);

  const completedMatchCount = Object.keys(results).length;
  const message = groupPhaseLocked
    ? 'Tournament review — how players have performed so far.'
    : 'Limited review until the group phase locks — some player names stay hidden.';

  return {
    meta: {
      groupPhaseLocked,
      revealNames,
      message,
      completedMatchCount,
      oddsSource: 'fifa-implied' as const
    },
    beatTheBookies,
    streaks,
    playerCards,
    groupCards,
    facts
  };
}
