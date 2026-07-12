import { PointsTimelineEntry } from '../../types';

interface PointsRaceChartProps {
  timeline: PointsTimelineEntry[];
}

export function PointsRaceChart({ timeline }: PointsRaceChartProps) {
  if (timeline.length === 0) {
    return <p className="kicker">No completed phases yet — points race will appear after results land.</p>;
  }

  const maxPoints = Math.max(
    ...timeline.flatMap((entry) => entry.players.map((p) => p.cumulativePoints)),
    1
  );

  return (
    <article className="card review-points-race">
      <h3>Points race</h3>
      <p className="kicker">Top 5 cumulative points by tournament phase</p>
      <div className="points-race-phases">
        {timeline.map((entry) => (
          <div key={entry.phase} className="points-race-phase">
            <h4>{entry.label}</h4>
            <ul className="points-race-bars">
              {entry.players.map((player) => {
                const width = Math.round((player.cumulativePoints / maxPoints) * 100);
                return (
                  <li key={`${entry.phase}-${player.userId}`} className="points-race-row">
                    <span className="points-race-name">{player.name}</span>
                    <div className="consensus-bar-track" aria-hidden="true">
                      <div className="consensus-bar-fill" style={{ width: `${Math.max(width, 2)}%` }} />
                    </div>
                    <span className="points-race-pts">{player.cumulativePoints}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </article>
  );
}
