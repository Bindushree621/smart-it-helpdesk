import { useEffect, useState } from 'react';
import { api } from './api.js';

const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

function NewTicket({ onCreated }) {
  const [f, setF] = useState({ title: '', description: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { onCreated(await api('/tickets', { method: 'POST', body: f })); setF({ title: '', description: '' }); }
    catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <form className="panel" onSubmit={submit}>
      <h2>Report a problem</h2>
      <input placeholder="What is wrong? e.g. Laptop will not connect to Wi-Fi" value={f.title}
        onChange={(e) => setF({ ...f, title: e.target.value })} required />
      <textarea rows="3" placeholder="Where, since when, and any error message" value={f.description}
        onChange={(e) => setF({ ...f, description: e.target.value })} required />
      {err && <p className="error" role="alert">{err}</p>}
      <button disabled={busy}>{busy ? 'Sending…' : 'Submit ticket'}</button>
    </form>
  );
}

function Ticket({ t, user, onChange }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const staff = user.role !== 'employee';
  const late = t.dueAt && !['Resolved', 'Closed'].includes(t.status) && new Date(t.dueAt) < new Date();

  const update = async (body) => onChange(await api(`/tickets/${t._id}`, { method: 'PATCH', body }));
  const comment = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onChange(await api(`/tickets/${t._id}/comments`, { method: 'POST', body: { text } }));
    setText('');
  };

  return (
    <article className={`ticket p-${t.priority}`}>
      <div className="row" onClick={() => setOpen(!open)}>
        <div>
          <strong>{t.title}</strong>
          <div className="muted">
            {t.category}, {t.priority} priority, {staff ? `from ${t.createdBy?.name}` : `handled by ${t.assignedTo?.name || 'unassigned'}`}
          </div>
        </div>
        <div className="right">
          {late && <span className="tag bad">Past SLA</span>}
          <span className="tag">{t.status}</span>
        </div>
      </div>
      {open && (
        <div className="detail">
          <p>{t.description}</p>
          <p className="muted">Due {t.dueAt ? new Date(t.dueAt).toLocaleString() : '-'}</p>
          {t.suggestions?.length > 0 && (
            <div className="hints">
              <h3>Suggested fixes</h3>
              {t.suggestions.map((s, i) => <p key={i}><b>{s.problem}:</b> {s.solution}</p>)}
            </div>
          )}
          {staff && (
            <div className="controls">
              <label>Status
                <select value={t.status} onChange={(e) => update({ status: e.target.value })}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label>Priority
                <select value={t.priority} onChange={(e) => update({ priority: e.target.value })}>
                  {['Low', 'Medium', 'High', 'Critical'].map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
            </div>
          )}
          <h3>Conversation</h3>
          {t.comments.length === 0 && <p className="muted">No messages yet.</p>}
          {t.comments.map((c, i) => <p key={i}><b>{c.name}:</b> {c.text}</p>)}
          <form className="inline" onSubmit={comment}>
            <input placeholder="Write a message" value={text} onChange={(e) => setText(e.target.value)} />
            <button>Send</button>
          </form>
        </div>
      )}
    </article>
  );
}

export default function Tickets({ user }) {
  const [list, setList] = useState([]);
  const [filter, setFilter] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    api(`/tickets${filter ? `?status=${encodeURIComponent(filter)}` : ''}`).then(setList).catch((e) => setErr(e.message));
  }, [filter]);

  const replace = (t) => setList((l) => l.map((x) => (x._id === t._id ? t : x)));

  return (
    <>
      {user.role === 'employee' && <NewTicket onCreated={(t) => setList([t, ...list])} />}
      <section>
        <div className="head">
          <h2>{user.role === 'employee' ? 'My tickets' : user.role === 'agent' ? 'Assigned to me' : 'All tickets'}</h2>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        {err && <p className="error">{err}</p>}
        {list.length === 0 && !err && <p className="muted">No tickets yet.</p>}
        {list.map((t) => <Ticket key={t._id} t={t} user={user} onChange={replace} />)}
      </section>
    </>
  );
}
