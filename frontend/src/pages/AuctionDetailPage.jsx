import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import api from '../api/axios';
import { createAuctionSocket } from '../api/socket';
import { useAuth } from '../context/AuthContext';
import Countdown from '../components/Countdown';
import PriceChart from '../components/PriceChart';
import { formatCurrency, formatDateTimeIN } from '../constants/categories';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBox';

export default function AuctionDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { user, token, isAuthenticated, updateWatchlist } = useAuth();
  const justCreated = Boolean(location.state?.justCreated);

  const [auction, setAuction] = useState(null);
  const [bids, setBids] = useState([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [bidAmount, setBidAmount] = useState('');
  const [bidError, setBidError] = useState('');
  const [bidSuccess, setBidSuccess] = useState('');
  const [placingBid, setPlacingBid] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [savingWatchlist, setSavingWatchlist] = useState(false);

  const hasConnectedOnce = useRef(false);

  const fetchAuctionData = useCallback(
    async ({ silent = false } = {}) => {
      try {
        if (!silent) setLoading(true);
        setError('');

        const [auctionRes, bidsRes] = await Promise.all([
          api.get(`/auctions/${id}`),
          api.get(`/auctions/${id}/bids`),
        ]);

        const nextAuction = auctionRes.data.auction;
        setAuction(nextAuction);
        setBids(bidsRes.data.bids || []);
        setBidAmount(String(nextAuction.currentPrice + nextAuction.minimumIncrement));
      } catch (err) {
        if (!silent) {
          setError(err.response?.data?.message || 'Unable to load auction details');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    setSelectedImage(0);
    fetchAuctionData();
  }, [fetchAuctionData]);

  // Connect authenticated Socket.IO room for this auction and refresh on reconnect
  useEffect(() => {
    if (!token) {
      setSocketConnected(false);
      return undefined;
    }

    hasConnectedOnce.current = false;
    const socket = createAuctionSocket(token);

    socket.on('connect', () => {
      setSocketConnected(true);
      socket.emit('auction:join', id);

      if (hasConnectedOnce.current) {
        fetchAuctionData({ silent: true });
      }
      hasConnectedOnce.current = true;
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('bid:new', (payload) => {
      if (payload.auctionId !== id) return;

      setAuction((prev) =>
        prev
          ? {
              ...prev,
              currentPrice: payload.currentPrice,
              bidCount: payload.bidCount,
              highestBidder: payload.highestBidder,
              endTime: payload.endTime || prev.endTime,
            }
          : prev
      );

      setBids((prev) => {
        if (prev.some((b) => b._id === payload.bid._id)) return prev;
        return [payload.bid, ...prev];
      });

      setBidAmount(
        String(Number(payload.currentPrice) + Number(auction?.minimumIncrement || 0))
      );
    });

    socket.on('auction:closed', (payload) => {
      if (payload.auctionId !== id) return;
      setAuction((prev) =>
        prev
          ? {
              ...prev,
              status: payload.status,
              winner: payload.winner,
              currentPrice: payload.currentPrice,
            }
          : prev
      );
    });

    return () => {
      socket.emit('auction:leave', id);
      socket.disconnect();
    };
  }, [id, token, fetchAuctionData, auction?.minimumIncrement]);

  const handlePlaceBid = async (e) => {
    e.preventDefault();
    setBidError('');
    setBidSuccess('');
    setPlacingBid(true);

    try {
      const { data } = await api.post(`/auctions/${id}/bids`, {
        amount: Number(bidAmount),
      });

      setAuction((prev) =>
        prev
          ? {
              ...prev,
              currentPrice: data.auction.currentPrice,
              bidCount: data.auction.bidCount,
              highestBidder: data.auction.highestBidder,
              endTime: data.auction.endTime || prev.endTime,
            }
          : prev
      );

      setBids((prev) => {
        if (prev.some((b) => b._id === data.bid._id)) return prev;
        return [data.bid, ...prev];
      });

      setBidAmount(String(data.auction.currentPrice + (auction?.minimumIncrement || 0)));
      setBidSuccess(
        data.extended ? 'Bid placed — timer extended by 2 minutes' : 'Bid placed'
      );
    } catch (err) {
      const status = err.response?.status;
      setBidError(err.response?.data?.message || 'Unable to place bid');
      // Outbid / stale price recovery: sync latest price & bids automatically
      if (status === 400 || status === 409) {
        fetchAuctionData({ silent: true });
      }
    } finally {
      setPlacingBid(false);
    }
  };

  if (loading) {
    return (
      <main className="container page">
        <LoadingState message="Loading auction..." />
      </main>
    );
  }

  if (error) {
    return (
      <main className="container page">
        <ErrorState message={error} onRetry={fetchAuctionData} />
      </main>
    );
  }

  if (!auction) {
    return (
      <main className="container page">
        <EmptyState
          title="Auction not found"
          message="This listing may have been removed or is not yet approved."
          action={
            <Link to="/" className="btn btn-ghost">
              Back to browse
            </Link>
          }
        />
      </main>
    );
  }

  const images = auction.images || [];
  const activeImage = images[selectedImage]?.url;
  const currentUserId = user?.id || user?._id;
  const isSeller = Boolean(currentUserId && auction.seller?._id === currentUserId);
  const isLeading = Boolean(currentUserId && auction.highestBidder?._id === currentUserId);
  const isWinner = Boolean(currentUserId && auction.winner?._id === currentUserId);

  const isEnded = auction.status === 'ended' || new Date(auction.endTime).getTime() <= Date.now();
  const isEndingSoon =
    !isEnded &&
    auction.status === 'active' &&
    new Date(auction.endTime).getTime() - Date.now() <= 60 * 60 * 1000;
  const minimumNextBid = auction.currentPrice + auction.minimumIncrement;
  const quickBidOptions = [
    minimumNextBid,
    auction.currentPrice + auction.minimumIncrement * 2,
    auction.currentPrice + auction.minimumIncrement * 5,
  ];
  const inWatchlist = Boolean(user?.watchlist?.includes(auction._id));

  const handleToggleWatchlist = async () => {
    try {
      setSavingWatchlist(true);
      const { data } = await api.post(`/users/watchlist/${auction._id}`);
      updateWatchlist(data.watchlist);
    } catch {
      // Ignore transient watchlist error
    } finally {
      setSavingWatchlist(false);
    }
  };

  return (
    <main className="container page">
      <div className="detail-top-bar">
        <Link to="/" className="back-link">
          &larr; Back to auctions
        </Link>
        <div className="detail-top-actions">
          {isAuthenticated && auction.status !== 'pending' && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={savingWatchlist}
              onClick={handleToggleWatchlist}
            >
              {inWatchlist ? 'Saved to watchlist' : 'Save to watchlist'}
            </button>
          )}
          {isAuthenticated && (
            <span className={`live-pill ${socketConnected ? 'online' : ''}`}>
              <span className="live-dot" />
              {socketConnected ? 'Live updates on' : 'Connecting...'}
            </span>
          )}
        </div>
      </div>

      {justCreated && (
        <div className="alert alert-success">
          Listing created. It is currently pending admin approval before appearing in public search.
        </div>
      )}

      <div className="detail-layout">
        <section className="glass-card gallery-card">
          <div className="gallery-main">
            {activeImage ? (
              <img src={activeImage} alt={auction.title} />
            ) : (
              <div className="auction-thumb-empty">No image uploaded</div>
            )}
          </div>

          {images.length > 1 && (
            <div className="gallery-thumbs">
              {images.map((img, idx) => (
                <button
                  key={img.url + idx}
                  type="button"
                  className={`gallery-thumb-btn ${idx === selectedImage ? 'active' : ''}`}
                  onClick={() => setSelectedImage(idx)}
                >
                  <img src={img.url} alt={`${auction.title} ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="glass-card detail-panel">
          <div className="badge-row">
            <span className="category-pill-inline">{auction.category}</span>
            {auction.location && <span className="category-pill-inline">{auction.location}</span>}
            {auction.status === 'pending' && (
              <span className="status-badge status-pending">Pending approval</span>
            )}
            {isEndingSoon && <span className="status-badge status-soon">Ending soon</span>}
            {isEnded && <span className="status-badge status-ended">Ended</span>}
            {!isEnded && isLeading && (
              <span className="status-badge status-leading">You are leading</span>
            )}
          </div>

          <h1 className="detail-title">{auction.title}</h1>
          <p className="detail-seller">
            Seller: {auction.seller?.name || 'Verified Seller'} · Zero buyer commission
          </p>

          <div className="price-grid">
            <div className="price-box">
              <span className="meta-label">Current bid</span>
              <p className="price-large">{formatCurrency(auction.currentPrice)}</p>
            </div>
            <div className="price-box">
              <span className="meta-label">Time remaining</span>
              <p className="time-large">
                <Countdown endTime={auction.endTime} />
              </p>
            </div>
          </div>

          <div className="detail-list" style={{ marginBottom: '1.1rem' }}>
            <div className="detail-row">
              <span>Starting price</span>
              <span>{formatCurrency(auction.startingPrice)}</span>
            </div>
            <div className="detail-row">
              <span>Minimum increment</span>
              <span>{formatCurrency(auction.minimumIncrement)}</span>
            </div>
            <div className="detail-row">
              <span>Minimum next bid</span>
              <span>{formatCurrency(minimumNextBid)}</span>
            </div>
            <div className="detail-row">
              <span>Closes at (IST)</span>
              <span>{formatDateTimeIN(auction.endTime)}</span>
            </div>
          </div>

          {/* Bid Box */}
          <div className="bid-panel">
            {auction.status === 'pending' ? (
              <p className="muted-copy">
                Bidding opens once an administrator approves this listing.
              </p>
            ) : isEnded ? (
              <div>
                <p className="bid-panel-title">Auction closed</p>
                <p className="muted-copy">
                  {isWinner
                    ? 'You won this auction.'
                    : auction.winner?.name
                    ? `Winner: ${auction.winner.name}`
                    : 'Ended with no bids placed.'}
                </p>
              </div>
            ) : !isAuthenticated ? (
              <div className="bid-guest-box">
                <p className="muted-copy">Sign in to place live bids on this item.</p>
                <Link to="/login" className="btn btn-primary btn-sm">
                  Sign in to bid
                </Link>
              </div>
            ) : isSeller ? (
              <p className="muted-copy">You cannot bid on your own listing.</p>
            ) : (
              <form onSubmit={handlePlaceBid}>
                {bidError && <div className="alert alert-error">{bidError}</div>}
                {bidSuccess && <div className="alert alert-success">{bidSuccess}</div>}

                <div className="quick-bid-row" aria-label="Quick bid presets">
                  {quickBidOptions.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`pill-btn tabular ${
                        Number(bidAmount) === preset ? 'active' : ''
                      }`}
                      onClick={() => setBidAmount(String(preset))}
                    >
                      {formatCurrency(preset)}
                    </button>
                  ))}
                </div>

                <label className="form-label" htmlFor="bidAmount">
                  Your bid (minimum {formatCurrency(minimumNextBid)})
                </label>
                <div className="bid-form-row">
                  <input
                    id="bidAmount"
                    type="number"
                    min={minimumNextBid}
                    step="1"
                    className="form-input tabular"
                    value={bidAmount}
                    onChange={(e) => setBidAmount(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-primary" disabled={placingBid}>
                    {placingBid ? 'Placing...' : 'Place bid'}
                  </button>
                </div>

                <p className="soft-close-note">
                  Anti-sniping: any bid in the final 2 minutes extends closing by 2 minutes.
                </p>
              </form>
            )}
          </div>

          <div className="description-block">
            <h2>Lot description &amp; provenance</h2>
            <p>{auction.description}</p>
          </div>
        </section>
      </div>

      {/* Price Chart + Bid History */}
      <div className="analytics-grid">
        <section className="glass-card section-card">
          <h2 className="section-heading">Price chart (INR)</h2>
          <PriceChart bids={bids} startingPrice={auction.startingPrice} />
        </section>

        <section className="glass-card section-card">
          <h2 className="section-heading">Bid history ({bids.length})</h2>

          {bids.length === 0 ? (
            <div className="empty-inline">No bids yet. Be the first to bid.</div>
          ) : (
            <ul className="bid-history-list">
              {bids.map((bid, idx) => {
                const isMine = currentUserId && bid.bidder?._id === currentUserId;
                return (
                  <li key={bid._id} className="bid-history-item">
                    <div>
                      <span className="bidder-name">
                        {bid.bidder?.name || 'Bidder'}
                        {isMine ? ' (You)' : ''}
                      </span>
                      <span className="bid-time">{formatDateTimeIN(bid.createdAt)}</span>
                    </div>
                    <div className="bid-amount-col">
                      <span className="bid-amount">{formatCurrency(bid.amount)}</span>
                      {idx === 0 && <span className="role-badge">Highest</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
