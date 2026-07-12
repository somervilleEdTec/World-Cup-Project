import { GroupPerformanceCard } from '../../types';

interface GroupPerformanceGridProps {
  cards: GroupPerformanceCard[];
}

export function GroupPerformanceGrid({ cards }: GroupPerformanceGridProps) {
  return (
    <article className="card review-group-grid-wrap">
      <h3>Group performance</h3>
      <p className="kicker">Consensus strength and collective accuracy</p>
      <div className="review-group-grid">
        {cards.map((card) => (
          <div key={card.groupId} className="review-group-card">
            <h4>Group {card.groupId}</h4>
            <p>
              <strong>{card.modalPct}%</strong> consensus on full standings
            </p>
            <p>{card.distinctWinners} different predicted winners</p>
            {card.predictedLeaderTotal > 0 && (
              <p>
                {card.predictedLeaderCorrect}/{card.predictedLeaderTotal} picked the actual group
                winner
              </p>
            )}
            {card.avgCorrectResultPct > 0 && (
              <p>{card.avgCorrectResultPct}% correct results in group fixtures</p>
            )}
          </div>
        ))}
      </div>
    </article>
  );
}
