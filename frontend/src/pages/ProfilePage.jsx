import { useAuth } from '../context/AuthContext';
import { EmptyState } from '../components/StateBox';

export default function ProfilePage() {
  const { user, logout } = useAuth();

  if (!user) {
    return (
      <main className="container page">
        <EmptyState title="No active profile" message="Please sign in to view your account." />
      </main>
    );
  }

  return (
    <main className="container page">
      <div className="glass-card profile-card">
        <h1 className="card-title">{user.name}</h1>
        <p className="card-subtitle">Account details and session status.</p>

        <div className="detail-list">
          <div className="detail-row">
            <span>Email</span>
            <span>{user.email}</span>
          </div>
          <div className="detail-row">
            <span>Role</span>
            <span className="role-badge">{user.role}</span>
          </div>
          <div className="detail-row">
            <span>Status</span>
            <span>{user.isBlocked ? 'Blocked' : 'Active'}</span>
          </div>
        </div>

        <div style={{ marginTop: '1.5rem' }}>
          <button type="button" className="btn btn-danger" onClick={logout}>
            Sign out
          </button>
        </div>
      </div>
    </main>
  );
}
