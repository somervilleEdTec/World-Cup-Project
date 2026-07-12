import { PointsRaceSnapshot } from '../../types';

interface PointsRaceStripProps {
  snapshots: PointsRaceSnapshot[];
}

const SNAPSHOT_TITLES: Record<string, string> = {
  'group-r1': 'After group round 1',
  'group-r2': 'After group round 2',
  'group-r3': 'After group round 3',
  'knockout-r32': 'After round of 32',
  'knockout-r16': 'After round of 16',
  'knockout-qf': 'After quarter-finals'
};

function snapshotTitle(key: string): string {
  return SNAPSHOT_TITLES[key] ?? key;
}

export function PointsRaceStrip({ snapshots }: PointsRaceStripProps) {
  const active = snapshots.filter((snapshot) => snapshot.active);
  if (active.length === 0) {
    return (
      <article className="card review-points-race">
        <h3>Points race</h3>
        <p className="kicker">Standings after each group round and knockout stage will appear here.</p>
      </article>
    );
  }

  return (
    <article className="card review-points-race">
      <h3>Points race</h3>
      <p className="kicker">Total points after each group round and knockout stage</p>
      <div
        className="points-race-strip"
        style={{ gridTemplateColumns: `repeat(${active.length}, minmax(0, 1fr))` }}
      >
        {active.map((snapshot) => (
          <div key={snapshot.key} className="points-race-col">
            <h4 title={snapshotTitle(snapshot.key)}>{snapshot.label}</h4>
            <ol className="points-race-list">
              {snapshot.players.map((player) => (
                <li key={`${snapshot.key}-${player.userId}`}>
                  <span className="points-race-name" title={player.hidden ? undefined : player.name}>
                    {player.name}
                  </span>
                  <span className="points-race-pts">{player.points}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </article>
  );
}
