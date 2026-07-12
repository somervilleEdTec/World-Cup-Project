import { BookiesResponse } from '../../types';
import { BeatTheBookiesTable } from './BeatTheBookiesTable';
import { HotStreaksPanel } from './HotStreaksPanel';
import { ReviewFactsGrid } from './ReviewFactsGrid';

interface BookiesPanelProps {
  data: BookiesResponse;
}

export function BookiesPanel({ data }: BookiesPanelProps) {
  return (
    <section className="stack bookies-panel">
      <article className="card">
        <p className="kicker">{data.meta.message}</p>
        <p>
          {data.meta.completedMatchCount} completed fixture
          {data.meta.completedMatchCount === 1 ? '' : 's'}
        </p>
      </article>
      <BeatTheBookiesTable rows={data.beatTheBookies} oddsSource={data.meta.oddsSource} />
      <HotStreaksPanel streaks={data.streaks} />
      {data.facts.length > 0 && (
        <ReviewFactsGrid facts={data.facts} heading="Highlights" kicker="Best edges and streaks" />
      )}
    </section>
  );
}
