import { PointsRaceSnapshot } from '../../types';

interface PointsRaceStripProps {
  snapshots: PointsRaceSnapshot[];
}

const GROUP_KEYS = ['group-r1', 'group-r2', 'group-r3'] as const;
const KNOCKOUT_KEYS = ['knockout-r32', 'knockout-r16', 'knockout-qf'] as const;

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

function PointsRaceColumn({ snapshot }: { snapshot: PointsRaceSnapshot | undefined }) {
  if (!snapshot?.active) {
    return <div className="points-race-col points-race-col-empty" aria-hidden="true" />;
  }

  return (
    <div className="points-race-col">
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
  );
}

function PointsRaceRow({
  keys,
  byKey,
  showWhenEmpty
}: {
  keys: readonly string[];
  byKey: Record<string, PointsRaceSnapshot | undefined>;
  showWhenEmpty?: boolean;
}) {
  const hasActive = keys.some((key) => byKey[key]?.active);
  if (!hasActive && !showWhenEmpty) return null;

  return (
    <div className="points-race-row">
      {keys.map((key) => (
        <PointsRaceColumn key={key} snapshot={byKey[key]} />
      ))}
    </div>
  );
}

export function PointsRaceStrip({ snapshots }: PointsRaceStripProps) {
  const byKey = Object.fromEntries(snapshots.map((snapshot) => [snapshot.key, snapshot]));
  const hasGroup = GROUP_KEYS.some((key) => byKey[key]?.active);
  const hasKnockout = KNOCKOUT_KEYS.some((key) => byKey[key]?.active);

  if (!hasGroup && !hasKnockout) {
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
      <div className="points-race-strip">
        <PointsRaceRow keys={GROUP_KEYS} byKey={byKey} />
        <PointsRaceRow keys={KNOCKOUT_KEYS} byKey={byKey} showWhenEmpty={hasGroup} />
      </div>
    </article>
  );
}
