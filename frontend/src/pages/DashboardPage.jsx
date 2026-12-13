import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import AuctionCard from '../components/AuctionCard';
import Countdown from '../components/Countdown';
import { formatCurrency } from '../constants/categories';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBox';

const TABS = [
  { key: 'watchlist', label: 'Watchlist' },
  { key: 'listings', label: 'My Listings' },
  { key: 'bids', label: 'My Bids' },
  { key: 'won', label: 'Won Auctions' },
];

export default function DashboardPage() {
  const { user, updateWatchlist } = useAuth();
  const [activeTab, setActiveTab] = useState('watchlist');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currentUserId = user?.id || user?._id;

  const loadTabData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      if (activeTab === 'watchlist') {
        const { data } = await api.get('/users/watchlist');
        setItems(data.auctions || []);
      } else if (activeTab === 'listings') {
        const { data } = await api.get('/users/my-listings');
        setItems(data.auctions || []);
      } else if (activeTab === 'bids') {
        const { data } = await api.get('/users/my-bids');
        setItems(data.bids || []);
      } else {
        const { data } = await api.get('/users/won-auctions');
        setItems(data.auctions || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const handleRemoveWatchlist = async (auctionId) => {
    try {
      const { data } = await api.post(`/users/watchlist/${auctionId}`);
      updateWatchlist(data.watchlist);
      setItems((prev) => prev.filter((item) => item._id !== auctionId));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update watchlist');
    }
  };

  return (
    <main className="container page">
      <section className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Track your watchlist, listings, bids, and won items.</p>
        </div>
        <Link to="/create-listing" className="btn btn-primary">
          Create listing
        </Link>
      </section>

      <div className="tabs-bar" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState message="Loading..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadTabData} />
      ) : items.length === 0 ? (
        <EmptyState
          title={`No ${TABS.find((t) => t.key === activeTab)?.label.toLowerCase()}`}
          message={
            activeTab === 'watchlist'
              ? 'Save auctions you want to follow.'
              : activeTab === 'listings'
              ? 'You have not created any listings yet.'
              : activeTab === 'bids'
              ? 'You have not placed any bids yet.'
              : 'Auctions you win will appear here once they close.'
          }
          action={
            <Link to={activeTab === 'listings' ? '/create-listing' : '/'} className="btn btn-ghost">
              {activeTab === 'listings' ? 'Create listing' : 'Browse auctions'}
            </Link>
          }
        />
      ) : activeTab === 'watchlist' ? (
        <div className="auction-grid">
          {items.map((auction) => (
            <div key={auction._id} className="watchlist-item-wrap">
              <AuctionCard auction={auction} />
              <button
                type="button"
                className="btn btn-ghost btn-sm watchlist-remove-btn"
                onClick={() => handleRemoveWatchlist(auction._id)}
              >
                Remove from watchlist
              </button>
            </div>
          ))}
        </div>
      ) : activeTab === 'listings' ? (
        <div className="surface-card data-list">
          {items.map((auction) => (
            <div key={auction._id} className="data-row">
              <div className="data-main">
                <Link to={`/auctions/${auction._id}`} className="row-title">
                  {auction.title}
                </Link>
                <span className="row-sub">
                  {auction.category} · {auction.bidCount || 0} bids ·{' '}
                  <Countdown endTime={auction.endTime} />
                </span>
              </div>
              <div className="data-right">
                <span className="row-price tabular">{formatCurrency(auction.currentPrice)}</span>
                <span className={`status-badge status-${auction.status === 'active' ? 'leading' : auction.status === 'pending' ? 'pending' : 'ended'}`}>
                  {auction.status}
                </span>
                <Link to={`/auctions/${auction._id}`} className="btn btn-ghost btn-sm">
                  View
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : activeTab === 'bids' ? (
        <div className="surface-card data-list">
          {items.map(({ auction, myHighestBid }) => {
            const isEnded =
              auction.status === 'ended' || new Date(auction.endTime).getTime() <= Date.now();
            const isLeading =
              currentUserId && auction.highestBidder?._id === currentUserId;
            const isWinner = currentUserId && auction.winner?._id === currentUserId;

            let badgeLabel = isLeading ? 'You are leading' : 'Outbid';
            let badgeClass = isLeading ? 'status-leading' : 'status-soon';
            if (isEnded) {
              badgeLabel = isWinner ? 'Won' : 'Ended';
              badgeClass = isWinner ? 'status-leading' : 'status-ended';
            }

            return (
              <div key={auction._id} className="data-row">
                <div className="data-main">
                  <Link to={`/auctions/${auction._id}`} className="row-title">
                    {auction.title}
                  </Link>
                  <span className="row-sub">
                    Your highest bid: {formatCurrency(myHighestBid)} · Current:{' '}
                    {formatCurrency(auction.currentPrice)} · <Countdown endTime={auction.endTime} />
                  </span>
                </div>
                <div className="data-right">
                  <span className={`status-badge ${badgeClass}`}>{badgeLabel}</span>
                  <Link to={`/auctions/${auction._id}`} className="btn btn-ghost btn-sm">
                    Open
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="surface-card data-list">
          {items.map((auction) => (
            <div key={auction._id} className="data-row">
              <div className="data-main">
                <Link to={`/auctions/${auction._id}`} className="row-title">
                  {auction.title}
                </Link>
                <span className="row-sub">
                  Seller: {auction.seller?.name || 'Seller'} · Ended{' '}
                  {new Date(auction.endTime).toLocaleDateString()}
                </span>
              </div>
              <div className="data-right">
                <span className="row-price tabular">{formatCurrency(auction.currentPrice)}</span>
                <span className="status-badge status-leading">Won</span>
                <Link to={`/auctions/${auction._id}`} className="btn btn-ghost btn-sm">
                  View
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
