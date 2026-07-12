import { ReviewResponse } from '../../types';
import { GroupPerformanceGrid } from './GroupPerformanceGrid';
import { PlayerPerformanceGrid } from './PlayerPerformanceGrid';
import { PointsRaceStrip } from './PointsRaceStrip';
import { ReviewFactsGrid } from './ReviewFactsGrid';

interface ReviewPanelProps {
  data: ReviewResponse;
}

export function ReviewPanel({ data }: ReviewPanelProps) {
  return (
    <section className="stack review-panel">
      <PointsRaceStrip snapshots={data.pointsRace} />
      <PlayerPerformanceGrid cards={data.playerCards} />
      <GroupPerformanceGrid cards={data.groupCards} />
      <ReviewFactsGrid facts={data.facts} />
    </section>
  );
}
