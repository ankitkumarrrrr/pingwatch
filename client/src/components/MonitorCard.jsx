import { Link } from 'react-router-dom';

const timeAgo = (date) => {
  if (!date) return 'never';
  const secs = Math.max(0, Math.floor((Date.now() - new Date(date)) / 1000));
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
};

export default function MonitorCard({ monitor, onToggle, onDelete }) {
  const status = monitor.isActive ? monitor.status : 'paused';

  return (
    <div className="card monitor">
      <div className="monitor-head">
        <span className={`badge ${status}`}>{status.toUpperCase()}</span>
        <h3><Link to={`/monitors/${monitor._id}`}>{monitor.name}</Link></h3>
      </div>

      {/* safe: the backend only accepts http(s) URLs */}
      <a href={monitor.url} target="_blank" rel="noreferrer noopener" className="url">
        {monitor.url}
      </a>

      <div className="meta">
        <span>Every {monitor.intervalMinutes} min</span>
        <span>Checked {timeAgo(monitor.lastCheckedAt)}</span>
        <span>{monitor.lastResponseTime != null ? `${monitor.lastResponseTime} ms` : '-'}</span>
        <span>{monitor.lastStatusCode ? `HTTP ${monitor.lastStatusCode}` : ''}</span>
      </div>

      <div className="actions">
        <Link to={`/monitors/${monitor._id}`} className="btn small">Details</Link>
        <button className="btn small" onClick={() => onToggle(monitor)}>
          {monitor.isActive ? 'Pause' : 'Resume'}
        </button>
        <button className="btn small danger" onClick={() => onDelete(monitor)}>
          Delete
        </button>
      </div>
    </div>
  );
}