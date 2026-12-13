import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { AUCTION_CATEGORIES } from '../constants/categories';
import AuctionCard from '../components/AuctionCard';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBox';

export default function HomePage() {
  const { isAuthenticated } = useAuth();

  const [auctions, setAuctions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    status: 'active',
    sort: 'endingSoon',
    page: 1,
  });

  const fetchAuctions = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get('/auctions', {
        params: {
          search: filters.search,
          category: filters.category,
          status: filters.status,
          sort: filters.sort,
          page: filters.page,
          limit: 9,
        },
      });
      setAuctions(data.auctions);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load auctions');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchAuctions();
  }, [fetchAuctions]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleReset = () => {
    setSearchInput('');
    setFilters({
      search: '',
      category: 'All',
      status: 'active',
      sort: 'endingSoon',
      page: 1,
    });
  };

  return (
    <main className="container page">
      <section className="page-header">
        <div>
          <h1 className="page-title">Auctions</h1>
          <p className="page-subtitle">Verified lots across India, priced in INR (₹).</p>
        </div>
        {isAuthenticated ? (
          <Link to="/create-listing" className="btn btn-primary">
            Create listing
          </Link>
        ) : (
          <Link to="/register" className="btn btn-ghost">
            Sign up to bid
          </Link>
        )}
      </section>

      <div className="filter-pills" aria-label="Quick category filter">
        {['All', ...AUCTION_CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pill-btn ${filters.category === cat ? 'active' : ''}`}
            onClick={() => handleFilterChange('category', cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <section className="glass-card filter-bar">
        <form className="search-group" onSubmit={handleSearchSubmit}>
          <input
            type="text"
            className="form-input"
            placeholder="Search by title or description..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            Search
          </button>
        </form>

        <div className="filter-controls">
          <select
            aria-label="Filter by category"
            className="form-input"
            value={filters.category}
            onChange={(e) => handleFilterChange('category', e.target.value)}
          >
            <option value="All">All categories</option>
            {AUCTION_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            className="form-input"
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="active">Active auctions</option>
            <option value="ended">Ended auctions</option>
            <option value="all">All approved</option>
          </select>

          <select
            aria-label="Sort auctions"
            className="form-input"
            value={filters.sort}
            onChange={(e) => handleFilterChange('sort', e.target.value)}
          >
            <option value="endingSoon">Ending soon</option>
            <option value="newest">Newest</option>
            <option value="priceAsc">Price: Low to High</option>
            <option value="priceDesc">Price: High to Low</option>
          </select>
        </div>
      </section>

      {loading ? (
        <LoadingState message="Loading auctions..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchAuctions} />
      ) : auctions.length === 0 ? (
        <EmptyState
          title="No auctions found"
          message="Try adjusting your search or category filter."
          action={
            <button type="button" className="btn btn-ghost" onClick={handleReset}>
              Reset filters
            </button>
          }
        />
      ) : (
        <>
          <div className="results-summary">
            Showing {auctions.length} of {pagination.total} auction(s)
          </div>

          <section className="auction-grid">
            {auctions.map((auction) => (
              <AuctionCard key={auction._id} auction={auction} />
            ))}
          </section>

          {pagination.totalPages > 1 && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={pagination.page <= 1}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
