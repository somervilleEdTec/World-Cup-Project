import { StreakHighlight } from '../../types';

interface HotStreaksPanelProps {
  streaks: StreakHighlight[];
  title: string;
  kicker: string;
  emptyMessage: string;
  lengthLabel?: string;
}

export function HotStreaksPanel({
  streaks,
  title,
  kicker,
  emptyMessage,
  lengthLabel = 'in a row'
}: HotStreaksPanelProps) {
  const visible = streaks.filter((streak) => !streak.hidden);

  return (
    <article className="card review-streaks-wrap">
      <h3>{title}</h3>
      <p className="kicker">{kicker}</p>
      {visible.length === 0 ? (
        <p className="kicker">{emptyMessage}</p>
      ) : (
        <ol className="review-streaks-list">
          {visible.map((streak) => (
            <li
              key={`${streak.kind}-${streak.userId}-${streak.length}-${streak.matches[0]?.matchId ?? 'x'}`}
              className={`review-streak-item${streak.isCurrentUser ? ' review-streak-you' : ''}`}
            >
              <div className="review-streak-header">
                <strong>
                  {streak.name}
                  {streak.isCurrentUser ? ' (you)' : ''}
                </strong>
                <span>
                  {streak.length} {lengthLabel} · ~1 in {streak.oneInN}
                </span>
              </div>
              <ul className="review-streak-matches">
                {streak.matches.map((match) => (
                  <li key={match.matchId}>
                    {match.label}
                    {match.scoreline ? ` (${match.scoreline})` : ''} — {match.outcomeOdds.toFixed(2)} (
                    {match.impliedPct}%)
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}
