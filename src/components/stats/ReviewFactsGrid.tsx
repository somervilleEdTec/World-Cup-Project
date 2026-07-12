import { ReviewFact } from '../../types';

interface ReviewFactsGridProps {
  facts: ReviewFact[];
  heading?: string;
  kicker?: string;
}

export function ReviewFactsGrid({
  facts,
  heading = 'Tournament facts',
  kicker = 'Ten highlights from the competition so far'
}: ReviewFactsGridProps) {
  return (
    <article className="card review-facts-wrap">
      <h3>{heading}</h3>
      <p className="kicker">{kicker}</p>
      <div className="review-facts-grid">
        {facts.map((fact) => (
          <div key={fact.id} className="review-fact-tile">
            <span className="review-fact-icon" aria-hidden="true">
              {fact.icon}
            </span>
            <h4>{fact.title}</h4>
            <p>{fact.text}</p>
          </div>
        ))}
      </div>
    </article>
  );
}
