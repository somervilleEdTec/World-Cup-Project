import { getMatches } from '../../lib/matchResolver';
import {
  buildBeatTheBookies,
  buildBettingFacts,
  buildTopExactScoreStreaks,
  buildTopStreaks
} from '../../lib/bettingInsights';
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

export async function computeBookiesStats(nowIso = new Date().toISOString(), currentUserId?: string) {
  const db = getDb();
  const results = await getResultsMap();
  const userPicks = await loadCompetitionUserPicks();
  const matches = getMatches({}, results).filter(
    (m) => m.homeTeamId !== 'tbd' && m.awayTeamId !== 'tbd'
  );

  const dbGroupLocked = await isTournamentGroupPhaseLocked(db);
  const groupPhaseLocked = dbGroupLocked || shouldLockGroup(nowIso);
  const revealNames = groupPhaseLocked;

  const beatTheBookies = buildBeatTheBookies(userPicks, results, matches, {
    revealNames,
    currentUserId
  });
  const streaks = buildTopStreaks(userPicks, results, matches, {
    revealNames,
    currentUserId
  });
  const exactScoreStreaks = buildTopExactScoreStreaks(userPicks, results, matches, {
    revealNames,
    currentUserId
  });
  const facts = buildBettingFacts(beatTheBookies, streaks, exactScoreStreaks);

  const completedMatchCount = Object.keys(results).length;
  const message = groupPhaseLocked
    ? 'FIFA-implied odds vs how players have picked so far.'
    : 'Limited bookies view until the group phase locks — some player names stay hidden.';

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
    exactScoreStreaks,
    facts
  };
}
