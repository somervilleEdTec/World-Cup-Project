import { getMatches } from '../../lib/matchResolver';
import { buildRoadToFinal } from '../../lib/roadToFinal';
import { rankPlayersForStats } from '../../lib/leagueImpact';
import { shouldLockGroup } from '../../lib/tournamentLogic';
import { isTournamentFinalComplete } from '../../lib/tieBreakCoinFlip';
import { getDb } from '../database';
import { getResultsMap } from './leaderboard';
import { loadCompetitionUserPicks } from './competitionPicks';

async function isTournamentGroupPhaseLocked(db: ReturnType<typeof getDb>): Promise<boolean> {
  const row = await db.get<{ locked: number }>(
    `SELECT 1 AS locked FROM prediction_meta WHERE group_locked = 1 LIMIT 1`
  );
  return Boolean(row?.locked);
}

export async function computeRoadToFinalStats(
  nowIso = new Date().toISOString(),
  selectedUserId?: string,
  currentUserId?: string
) {
  const db = getDb();
  const results = await getResultsMap();
  const userPicks = await loadCompetitionUserPicks();
  const matches = getMatches({}, results).filter(
    (m) => m.homeTeamId !== 'tbd' && m.awayTeamId !== 'tbd'
  );

  const dbGroupLocked = await isTournamentGroupPhaseLocked(db);
  const groupPhaseLocked = dbGroupLocked || shouldLockGroup(nowIso);
  const ranked = rankPlayersForStats(userPicks, results);
  const fallbackUserId = selectedUserId ?? ranked[0]?.userId;
  const { players, road } = buildRoadToFinal(
    userPicks,
    results,
    matches,
    fallbackUserId ?? ''
  );

  const tournamentComplete = isTournamentFinalComplete(results);

  return {
    meta: {
      groupPhaseLocked,
      tournamentComplete,
      message: road
        ? 'If every remaining pick is correct, this is your route to the final standings.'
        : 'Select a player to view their road to the final.'
    },
    players: players.map((p) => ({
      ...p,
      isCurrentUser: currentUserId ? p.userId === currentUserId : false
    })),
    road
  };
}
