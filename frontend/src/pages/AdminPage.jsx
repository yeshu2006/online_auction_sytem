import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../constants/categories';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBox';

const LISTING_FILTERS = ['pending', 'active', 'ended', 'removed', 'all'];

export default function AdminPage() {
  const { user } = useAuth();
  const [section, setSection] = useState('listings');
  const [statusFilter, setStatusFilter] = useState('pending');

  const [listings, setListings] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const currentUserId = user?.id || user?._id;

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      if (section === 'listings') {
        const { data } = await api.get('/admin/listings', {
          params: { status: statusFilter },
        });
        setListings(data.auctions || []);
      } else {
        const { data } = await api.get('/admin/users');
        setUsers(data.users || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load admin data');
    } finally {
      setLoading(false);
    }
  }, [section, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApprove = async (id) => {
    try {
      setBusyId(id);
      await api.patch(`/admin/listings/${id}/approve`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to approve listing');
    } finally {
      setBusyId('');
    }
  };

  const handleRemove = async (id) => {
    try {
      setBusyId(id);
      await api.patch(`/admin/listings/${id}/remove`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove listing');
    } finally {
      setBusyId('');
    }
  };

  const handleToggleBlock = async (targetUser) => {
    try {
      setBusyId(targetUser._id);
      const { data } = await api.patch(`/admin/users/${targetUser._id}/block`, {
        isBlocked: !targetUser.isBlocked,
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === targetUser._id ? { ...u, isBlocked: data.user.isBlocked } : u))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user status');
    } finally {
      setBusyId('');
    }
  };

  return (
    <main className="container page">
      <section className="page-header">
        <div>
          <h1 className="page-title">Admin</h1>
          <p className="page-subtitle">Review listings and manage user accounts.</p>
        </div>
      </section>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${section === 'listings' ? 'active' : ''}`}
          onClick={() => setSection('listings')}
        >
          Listings
        </button>
        <button
          type="button"
          className={`tab-btn ${section === 'users' ? 'active' : ''}`}
          onClick={() => setSection('users')}
        >
          Users
        </button>
      </div>

      {section === 'listings' && (
        <div className="filter-pills">
          {LISTING_FILTERS.map((key) => (
            <button
              key={key}
              type="button"
              className={`pill-btn ${statusFilter === key ? 'active' : ''}`}
              onClick={() => setStatusFilter(key)}
            >
              {key.charAt(0).toUpperCase() + key.slice(1)}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <LoadingState message="Loading..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : section === 'listings' ? (
        listings.length === 0 ? (
          <EmptyState
            title="No listings in this view"
            message="Switch the status filter to inspect other listings."
          />
        ) : (
          <div className="surface-card data-list">
            {listings.map((auction) => (
              <div key={auction._id} className="data-row">
                <div className="data-main">
                  <Link to={`/auctions/${auction._id}`} className="row-title">
                    {auction.title}
                  </Link>
                  <span className="row-sub">
                    Seller: {auction.seller?.name} ({auction.seller?.email}) · {auction.category} ·{' '}
                    {formatCurrency(auction.currentPrice)}
                  </span>
                </div>
                <div className="data-right">
                  <span
                    className={`status-badge ${
                      auction.status === 'active'
                        ? 'status-leading'
                        : auction.status === 'pending'
                        ? 'status-pending'
                        : 'status-ended'
                    }`}
                  >
                    {auction.status}
                  </span>

                  {auction.status === 'pending' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyId === auction._id}
                      onClick={() => handleApprove(auction._id)}
                    >
                      Approve
                    </button>
                  )}

                  {auction.status !== 'removed' && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={busyId === auction._id}
                      onClick={() => handleRemove(auction._id)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : users.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <div className="surface-card data-list">
          {users.map((u) => {
            const isSelf = currentUserId === u._id;
            return (
              <div key={u._id} className="data-row">
                <div className="data-main">
                  <span className="row-title">
                    {u.name} {isSelf ? '(You)' : ''}
                  </span>
                  <span className="row-sub">
                    {u.email} · Joined {new Date(u.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="data-right">
                  <span className="role-badge">{u.role}</span>
                  <span
                    className={`status-badge ${
                      u.isBlocked ? 'status-ended' : 'status-leading'
                    }`}
                  >
                    {u.isBlocked ? 'Blocked' : 'Active'}
                  </span>
                  <button
                    type="button"
                    className={`btn btn-sm ${u.isBlocked ? 'btn-ghost' : 'btn-danger'}`}
                    disabled={isSelf || busyId === u._id}
                    onClick={() => handleToggleBlock(u)}
                  >
                    {u.isBlocked ? 'Unblock' : 'Block'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
