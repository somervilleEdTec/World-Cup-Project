import { PlayerPerformanceCard } from '../../types';

interface PlayerPerformanceGridProps {
  cards: PlayerPerformanceCard[];
}

export function PlayerPerformanceGrid({ cards }: PlayerPerformanceGridProps) {
  const visible = cards.filter((c) => !c.hidden);

  return (
    <article className="card review-player-grid-wrap">
      <h3>Individual performance</h3>
      <p className="kicker">Accuracy and scoring breakdown per player</p>
      {visible.length === 0 ? (
        <p className="kicker">Player details hidden until the group phase locks.</p>
      ) : (
        <div className="review-player-grid">
          {visible.map((card) => (
            <div
              key={card.userId}
              className={`review-player-card${card.isCurrentUser ? ' review-player-card-you' : ''}`}
            >
              <div className="review-player-card-header">
                <strong>
                  #{card.rank} {card.name}
                  {card.isCurrentUser ? ' (you)' : ''}
                </strong>
                <span>{card.points} pts</span>
              </div>
              <div className="review-player-metrics">
                <div className="review-metric-row">
                  <span>Correct results</span>
                  <div className="consensus-bar-track" aria-hidden="true">
                    <div
                      className="consensus-bar-fill"
                      style={{ width: `${Math.max(card.correctResultPct, 2)}%` }}
                    />
                  </div>
                  <span>{card.correctResultPct}%</span>
                </div>
                <div className="review-metric-row">
                  <span>Exact scores</span>
                  <div className="consensus-bar-track" aria-hidden="true">
                    <div
                      className="consensus-bar-fill"
                      style={{ width: `${Math.max(card.exactScorePct, 2)}%` }}
                    />
                  </div>
                  <span>{card.exactScorePct}%</span>
                </div>
              </div>
              <ul className="review-player-stats-list">
                <li>CR {card.correctResults} · ES {card.exactScores}</li>
                <li>GP {card.groupPositionPoints} · BP {card.multiplierBonusPoints} · TP {card.bonusPoints}</li>
                <li>Best match: {card.bestSingleMatchPoints} pts</li>
              </ul>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
