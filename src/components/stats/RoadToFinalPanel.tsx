import { useState } from 'react';
import { fetchRoadToFinal } from '../../services/apiClient';
import { RoadToFinalResponse } from '../../types';
import { RoadPathStepper } from './RoadPathStepper';

interface RoadToFinalPanelProps {
  initialData: RoadToFinalResponse;
}

export function RoadToFinalPanel({ initialData }: RoadToFinalPanelProps) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const selectedId =
    data.road?.userId ?? data.players.find((p) => p.isCurrentUser)?.userId ?? data.players[0]?.userId;

  const selectPlayer = (userId: string) => {
    setLoading(true);
    fetchRoadToFinal(userId)
      .then((response) => setData(response))
      .finally(() => setLoading(false));
  };

  const road = data.road;

  return (
    <section className="stack road-to-final-panel">
      <article className="card">
        <p className="kicker">{data.meta.message}</p>
        <label className="road-player-selector">
          Player
          <select
            value={selectedId ?? ''}
            onChange={(event) => selectPlayer(event.target.value)}
            disabled={loading || data.players.length === 0}
          >
            {data.players.map((player) => (
              <option key={player.userId} value={player.userId}>
                #{player.currentRank} {player.name}
                {player.isCurrentUser ? ' (you)' : ''}
              </option>
            ))}
          </select>
        </label>
      </article>

      {loading && <section className="card">Updating route…</section>}

      {road && !loading && (
        <>
          <article className={`card road-status-banner road-status-${road.status}`}>
            <h3>{road.name}&apos;s road</h3>
            <p>
              Now <strong>#{road.currentRank}</strong> on {road.currentPoints} pts → projected{' '}
              <strong>#{road.projectedRank}</strong> on {road.projectedPoints} pts
            </p>
            <p className="road-status-label">{road.statusLabel}</p>
            {road.bonusProjection && (
              <p>
                Podium bonus potential: <strong>+{road.bonusProjection.potential} TP</strong> if
                final placings match committed picks
              </p>
            )}
          </article>

          <article className="card">
            <h3>Fixture path</h3>
            <p className="kicker">Cumulative points if remaining picks land</p>
            <RoadPathStepper road={road} />
          </article>

          <article className="card road-players-summary">
            <h3>All players</h3>
            <ul className="road-players-list">
              {data.players.map((player) => (
                <li key={player.userId}>
                  <button
                    type="button"
                    className={player.userId === selectedId ? 'active-tab' : undefined}
                    onClick={() => selectPlayer(player.userId)}
                  >
                    #{player.currentRank} {player.name} → #{player.projectedRank} ({player.statusLabel})
                  </button>
                </li>
              ))}
            </ul>
          </article>
        </>
      )}
    </section>
  );
}
