import { BeatTheBookiesRow } from '../../types';

interface BeatTheBookiesTableProps {
  rows: BeatTheBookiesRow[];
  oddsSource: 'fifa-implied';
}

export function BeatTheBookiesTable({ rows, oddsSource }: BeatTheBookiesTableProps) {
  const visible = rows.filter((row) => !row.hidden);

  return (
    <article className="card review-beat-bookies">
      <h3>Beat the bookies</h3>
      <p className="kicker">
        Who beats FIFA-implied odds — edge is actual hit rate minus what the rankings expected
      </p>
      {visible.length === 0 ? (
        <p className="kicker">Need at least 5 completed picks per player with results.</p>
      ) : (
        <div className="review-beat-bookies-table-wrap">
          <table className="review-beat-bookies-table">
            <thead>
              <tr>
                <th>Player</th>
                <th>Edge</th>
                <th>Hit %</th>
                <th>Expected</th>
                <th>Underdogs</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr
                  key={row.userId}
                  className={row.isCurrentUser ? 'review-beat-bookies-you' : undefined}
                >
                  <td>
                    {row.name}
                    {row.isCurrentUser ? ' (you)' : ''}
                  </td>
                  <td className={row.edgePp >= 0 ? 'review-edge-positive' : 'review-edge-negative'}>
                    {row.edgePp >= 0 ? '+' : ''}
                    {row.edgePp}pp
                  </td>
                  <td>{row.actualHitPct}%</td>
                  <td>{row.impliedBaselinePct}%</td>
                  <td>
                    {row.underdogHits}/{row.underdogPicks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="review-odds-footnote">
        Odds estimated from opening-day FIFA rankings ({oddsSource}) — no bookmaker API.
      </p>
    </article>
  );
}
