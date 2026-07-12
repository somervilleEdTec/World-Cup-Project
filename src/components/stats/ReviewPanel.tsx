import { ReviewResponse } from '../../types';
import { GroupPerformanceGrid } from './GroupPerformanceGrid';
import { PlayerPerformanceGrid } from './PlayerPerformanceGrid';
import { PointsRaceChart } from './PointsRaceChart';
import { ReviewFactsGrid } from './ReviewFactsGrid';

interface ReviewPanelProps {
  data: ReviewResponse;
}

export function ReviewPanel({ data }: ReviewPanelProps) {
  return (
    <section className="stack review-panel">
      <article className="card">
        <p className="kicker">{data.meta.message}</p>
        <p>
          {data.meta.completedMatchCount} completed fixture
          {data.meta.completedMatchCount === 1 ? '' : 's'}
        </p>
      </article>
      <PointsRaceChart timeline={data.pointsTimeline} />
      <PlayerPerformanceGrid cards={data.playerCards} />
      <GroupPerformanceGrid cards={data.groupCards} />
      <ReviewFactsGrid facts={data.facts} />
    </section>
  );
}
