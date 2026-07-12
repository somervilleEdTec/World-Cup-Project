import { ReviewFact } from '../../types';

interface ReviewFactsGridProps {
  facts: ReviewFact[];
}

export function ReviewFactsGrid({ facts }: ReviewFactsGridProps) {
  return (
    <article className="card review-facts-wrap">
      <h3>Tournament facts</h3>
      <p className="kicker">Ten highlights from the competition so far</p>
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
