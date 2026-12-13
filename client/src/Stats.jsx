import { useEffect, useState } from 'react';
import { api } from './api.js';

export default function Stats() {
  const [s, setS] = useState(null);
  useEffect(() => { api('/tickets/stats').then(setS).catch(() => {}); }, []);
  if (!s) return null;
  const total = (arr) => arr.reduce((n, x) => n + x.count, 0);
  const max = Math.max(1, ...s.byCategory.map((c) => c.count));
  return (
    <section className="panel stats">
      <div className="figures">
        <div><b>{total(s.byStatus)}</b><span>tickets</span></div>
        <div><b>{s.byStatus.find((x) => x._id === 'Open')?.count || 0}</b><span>open</span></div>
        <div className={s.overdue ? 'bad' : ''}><b>{s.overdue}</b><span>past SLA</span></div>
        <div><b>{s.avgResolutionHours ?? '-'}</b><span>avg hours to resolve</span></div>
      </div>
      <div className="bars">
        {s.byCategory.map((c) => (
          <div key={c._id} className="bar">
            <span>{c._id}</span>
            <i style={{ width: `${(c.count / max) * 100}%` }} />
            <em>{c.count}</em>
          </div>
        ))}
      </div>
    </section>
  );
}
