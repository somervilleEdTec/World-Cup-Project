import { UserPicks } from '../../lib/predictionStats';
import { TournamentBonusPick } from '../../types';
import { getDb } from '../database';
import { competitionUserBindParams, competitionUserWhere } from './competitionUsers';

export async function loadCompetitionUserPicks(): Promise<UserPicks[]> {
  const db = getDb();
  const users = await db.all<{ id: string; display_name: string }>(
    `SELECT id, display_name FROM users WHERE ${competitionUserWhere()} ORDER BY display_name`,
    competitionUserBindParams()
  );

  return Promise.all(
    users.map(async (user) => {
      const committedRows = await db.all<{
        match_id: string;
        home_score: number;
        away_score: number;
        progressing_team_id: string | null;
      }>(
        `SELECT match_id, home_score, away_score, progressing_team_id
         FROM predictions WHERE user_id = ? AND state = 'committed'`,
        [user.id]
      );

      const picks = Object.fromEntries(
        committedRows.map((row) => [
          row.match_id,
          {
            matchId: row.match_id,
            homeScore: row.home_score,
            awayScore: row.away_score,
            progressingTeamId: row.progressing_team_id ?? undefined
          }
        ])
      );

      const meta = await db.get<{ bonus_committed: string | null }>(
        `SELECT bonus_committed FROM prediction_meta WHERE user_id = ?`,
        [user.id]
      );
      const bonus = meta?.bonus_committed
        ? (JSON.parse(meta.bonus_committed) as TournamentBonusPick)
        : undefined;

      return {
        userId: user.id,
        displayName: user.display_name,
        picks,
        bonus
      };
    })
  );
}
