import { Link } from 'react-router-dom';
import Countdown from './Countdown';
import { formatCurrency } from '../constants/categories';

export default function AuctionCard({ auction }) {
  const coverImage = auction.images?.[0]?.url;
  const isEnded = auction.status === 'ended' || new Date(auction.endTime).getTime() <= Date.now();
  const isEndingSoon =
    !isEnded &&
    auction.status === 'active' &&
    new Date(auction.endTime).getTime() - Date.now() <= 60 * 60 * 1000;

  return (
    <Link to={`/auctions/${auction._id}`} className="glass-card glass-card-interactive auction-card">
      <div className="auction-thumb">
        {coverImage ? (
          <img src={coverImage} alt={auction.title} loading="lazy" />
        ) : (
          <div className="auction-thumb-empty">No image</div>
        )}
        <span className="category-pill">{auction.category}</span>
        {isEndingSoon && <span className="status-badge status-soon card-badge">Ending soon</span>}
        {isEnded && <span className="status-badge status-ended card-badge">Ended</span>}
      </div>

      <div className="auction-body">
        <div>
          <h3 className="auction-title">{auction.title}</h3>
          {auction.location && <p className="auction-location">{auction.location}</p>}
        </div>

        <div className="auction-meta-row">
          <div>
            <span className="meta-label">Current bid</span>
            <p className="price-value">{formatCurrency(auction.currentPrice)}</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span className="meta-label">{auction.bidCount || 0} bids</span>
            <p className="meta-time">
              <Countdown endTime={auction.endTime} />
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
