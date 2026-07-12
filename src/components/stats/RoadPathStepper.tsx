import { teams } from '../../data/tournament';
import { TeamLabel } from '../TeamLabel';
import { formatKickoffBst } from '../../lib/formatDateTime';
import { RoadToFinalDetail } from '../../types';

interface RoadPathStepperProps {
  road: RoadToFinalDetail;
}

export function RoadPathStepper({ road }: RoadPathStepperProps) {
  return (
    <ol className="road-path-stepper">
      {road.nodes.map((node) => (
        <li key={`${node.kickoff}-${node.waveIndex}`} className="road-path-node">
          <div className="road-path-node-header">
            <strong>{node.label}</strong>
            <span className="road-path-kickoff">{formatKickoffBst(node.kickoff)}</span>
          </div>
          <ul className="road-path-fixtures">
            {node.fixtures.map((fixture) => {
              const homeTeam = teams.find((t) => t.id === fixture.homeTeamId);
              const awayTeam = teams.find((t) => t.id === fixture.awayTeamId);
              return (
                <li
                  key={fixture.matchId}
                  className={`road-path-fixture${fixture.completed ? ' road-path-fixture-done' : ' road-path-fixture-upcoming'}`}
                >
                  <div className="fixture-row">
                    {homeTeam && homeTeam.id !== 'tbd' ? (
                      <TeamLabel team={homeTeam} />
                    ) : (
                      <span>TBD</span>
                    )}
                    <strong>vs</strong>
                    {awayTeam && awayTeam.id !== 'tbd' ? (
                      <TeamLabel team={awayTeam} />
                    ) : (
                      <span>TBD</span>
                    )}
                  </div>
                  <p>
                    Pick: <strong>{fixture.pickLabel}</strong>
                  </p>
                  {fixture.completed ? (
                    <p>
                      Earned{' '}
                      <strong className={fixture.accuracy ? `road-accuracy-${fixture.accuracy}` : ''}>
                        {fixture.pointsEarned ?? 0}
                      </strong>{' '}
                      pts
                    </p>
                  ) : (
                    <p>Up to {fixture.pointsPotential} pts at stake</p>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="road-path-node-footer">
            <span>
              Total <strong>{node.cumulativePoints}</strong> pts
              {node.pointsDelta > 0 ? ` (+${node.pointsDelta})` : ''}
            </span>
            <span>
              Projected rank <strong>#{node.projectedRank}</strong>
            </span>
            {node.podiumBonus !== undefined && node.podiumBonus > 0 && (
              <span>
                Podium bonus <strong>+{node.podiumBonus}</strong> TP
              </span>
            )}
            {node.rivalWatch && (
              <span className="road-rival-watch">
                Gap to {node.rivalWatch.name}: {node.rivalWatch.gap} pts
              </span>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
