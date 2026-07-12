import { ReviewResponse } from '../../types';
import { BeatTheBookiesTable } from './BeatTheBookiesTable';
import { GroupPerformanceGrid } from './GroupPerformanceGrid';
import { HotStreaksPanel } from './HotStreaksPanel';
import { PlayerPerformanceGrid } from './PlayerPerformanceGrid';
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
      <BeatTheBookiesTable rows={data.beatTheBookies} oddsSource={data.meta.oddsSource} />
      <HotStreaksPanel streaks={data.streaks} />
      <PlayerPerformanceGrid cards={data.playerCards} />
      <GroupPerformanceGrid cards={data.groupCards} />
      <ReviewFactsGrid facts={data.facts} />
    </section>
  );
}
