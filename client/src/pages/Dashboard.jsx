import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import AddMonitorForm from '../components/AddMonitorForm';
import MonitorCard from '../components/MonitorCard';

export default function Dashboard() {
  const [monitors, setMonitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/monitors');
      setMonitors(res.data.monitors);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  // load once, then refresh every 30 seconds
  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  const handleAdd = async (data) => {
    const res = await api.post('/monitors', data); // errors are shown by the form
    setMonitors((prev) => [res.data.monitor, ...prev]);
    setTimeout(load, 3000); // pick up the first check result
  };

  const handleToggle = async (monitor) => {
    try {
      const res = await api.put(`/monitors/${monitor._id}`, { isActive: !monitor.isActive });
      setMonitors((prev) => prev.map((m) => (m._id === monitor._id ? res.data.monitor : m)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (monitor) => {
    if (!window.confirm(`Delete "${monitor.name}" and all its history?`)) return;
    try {
      await api.delete(`/monitors/${monitor._id}`);
      setMonitors((prev) => prev.filter((m) => m._id !== monitor._id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const up = monitors.filter((m) => m.isActive && m.status === 'up').length;
  const down = monitors.filter((m) => m.isActive && m.status === 'down').length;

  return (
    <main className="container">
      <div className="summary">
        <div className="card stat"><strong>{monitors.length}</strong><span>Monitors</span></div>
        <div className="card stat"><strong className="up-text">{up}</strong><span>Up</span></div>
        <div className="card stat"><strong className="down-text">{down}</strong><span>Down</span></div>
      </div>

      <AddMonitorForm onAdd={handleAdd} />

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted center">Loading monitors...</p>}
      {!loading && monitors.length === 0 && (
        <p className="muted center">No monitors yet. Add your first one above.</p>
      )}

      <div className="grid">
        {monitors.map((m) => (
          <MonitorCard key={m._id} monitor={m} onToggle={handleToggle} onDelete={handleDelete} />
        ))}
      </div>
    </main>
  );
}