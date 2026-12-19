import { useState } from 'react';
import { getErrorMessage } from '../api/client';

export default function AddMonitorForm({ onAdd }) {
  const [form, setForm] = useState({ name: '', url: '', intervalMinutes: 5 });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onAdd({ ...form, intervalMinutes: Number(form.intervalMinutes) });
      setForm({ name: '', url: '', intervalMinutes: 5 });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="card add-form" onSubmit={handleSubmit}>
      <h2>Add a monitor</h2>
      {error && <p className="error">{error}</p>}
      <div className="row">
        <input name="name" placeholder="Name (e.g. My website)" value={form.name} onChange={handleChange} required minLength={2} maxLength={60} />
        <input name="url" type="url" placeholder="https://example.com" value={form.url} onChange={handleChange} required />
        <select name="intervalMinutes" value={form.intervalMinutes} onChange={handleChange}>
          <option value={1}>Every 1 min</option>
          <option value={5}>Every 5 min</option>
          <option value={10}>Every 10 min</option>
        </select>
        <button className="btn primary" disabled={submitting}>
          {submitting ? 'Adding...' : 'Add'}
        </button>
      </div>
    </form>
  );
}