import { StreakHighlight } from '../../types';

interface HotStreaksPanelProps {
  streaks: StreakHighlight[];
}

export function HotStreaksPanel({ streaks }: HotStreaksPanelProps) {
  const visible = streaks.filter((streak) => !streak.hidden);

  return (
    <article className="card review-streaks-wrap">
      <h3>Hot streaks</h3>
      <p className="kicker">Longest correct-result runs and how unlikely they were by the odds</p>
      {visible.length === 0 ? (
        <p className="kicker">No streaks of 3+ correct results yet.</p>
      ) : (
        <ol className="review-streaks-list">
          {visible.map((streak) => (
            <li
              key={`${streak.userId}-${streak.length}-${streak.matches[0]?.matchId ?? 'x'}`}
              className={`review-streak-item${streak.isCurrentUser ? ' review-streak-you' : ''}`}
            >
              <div className="review-streak-header">
                <strong>
                  {streak.name}
                  {streak.isCurrentUser ? ' (you)' : ''}
                </strong>
                <span>
                  {streak.length} in a row · ~1 in {streak.oneInN}
                </span>
              </div>
              <ul className="review-streak-matches">
                {streak.matches.map((match) => (
                  <li key={match.matchId}>
                    {match.label} — {match.outcomeOdds.toFixed(2)} ({match.impliedPct}%)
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
