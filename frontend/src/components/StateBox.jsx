export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="glass-card state-box">
      <div className="spinner" />
      <p className="state-message" style={{ marginBottom: 0 }}>
        {message}
      </p>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', message = '', action = null }) {
  return (
    <div className="glass-card state-box">
      <h3 className="state-title">{title}</h3>
      {message && <p className="state-message">{message}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message = '', onRetry = null }) {
  return (
    <div className="glass-card state-box">
      <h3 className="state-title">{title}</h3>
      {message && <p className="state-message">{message}</p>}
      {onRetry && (
        <button type="button" className="btn btn-ghost" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
