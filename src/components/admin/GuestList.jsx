import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { toCsv } from '../../lib/csv.js';

const BLANK = { name: '', email: '', party_size: 1, group_name: '', lang: 'en', side: '', notes: '' };

// ============================================================
//  GuestList — searchable table of the master invite list with
//  inline delete, manual add, and CSV export.
// ============================================================
export default function GuestList({ refreshKey, onChange }) {
  const [guests, setGuests] = useState([]);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(BLANK);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from('guests').select('*').order('name');
    setGuests(data || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, [refreshKey]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return guests;
    return guests.filter((g) =>
      [g.name, g.email, g.group_name, g.side, g.notes]
        .some((v) => (v || '').toLowerCase().includes(term))
    );
  }, [guests, q]);

  const headcount = filtered.reduce((n, g) => n + (g.party_size || 1), 0);

  const del = async (id) => {
    setGuests((gs) => gs.filter((g) => g.id !== id));
    await supabase.from('guests').delete().eq('id', id);
    onChange?.();
  };

  const addGuest = async () => {
    if (!draft.name.trim()) return;
    const row = {
      ...draft,
      email: draft.email || null,
      group_name: draft.group_name || null,
      side: draft.side || null,
      notes: draft.notes || null,
      party_size: Number(draft.party_size) || 1,
    };
    const { data } = await supabase.from('guests').insert(row).select().single();
    if (data) setGuests((gs) => [...gs, data].sort((a, b) => a.name.localeCompare(b.name)));
    setDraft(BLANK); setAdding(false);
    onChange?.();
  };

  const exportCsv = () => {
    const rows = [['Name', 'Email', 'Party', 'Group', 'Lang', 'Side', 'Notes']];
    guests.forEach((g) => rows.push([
      g.name, g.email || '', g.party_size ?? 1, g.group_name || '', g.lang || '', g.side || '', g.notes || '',
    ]));
    const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'guest-list.csv'; a.click();
  };

  return (
    <div className="gl">
      <div className="gl-bar">
        <input className="gl-search" placeholder="Search guests…" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="gl-count">{filtered.length} guests · {headcount} heads</span>
        <div className="gl-actions">
          <button className="btn btn--sm" onClick={() => setAdding((a) => !a)}>{adding ? 'Cancel' : '+ Add guest'}</button>
          <button className="btn btn--sm btn--ghost" onClick={exportCsv} disabled={!guests.length}>Download CSV</button>
        </div>
      </div>

      {adding && (
        <div className="gl-add">
          <input placeholder="Name *" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <input placeholder="Email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
          <input type="number" min="1" placeholder="Party" value={draft.party_size} onChange={(e) => setDraft({ ...draft, party_size: e.target.value })} />
          <input placeholder="Group" value={draft.group_name} onChange={(e) => setDraft({ ...draft, group_name: e.target.value })} />
          <select value={draft.lang} onChange={(e) => setDraft({ ...draft, lang: e.target.value })}>
            <option value="en">EN</option><option value="es">ES</option><option value="pt">PT</option>
          </select>
          <button className="btn btn--sm" onClick={addGuest}>Save</button>
        </div>
      )}

      <div className="gl-table">
        <div className="gl-head">
          <span>Name</span><span>Email</span><span>Party</span><span>Group</span><span>Lang</span><span></span>
        </div>
        {filtered.map((g) => (
          <div className="gl-row" key={g.id}>
            <span><strong>{g.name}</strong>{g.side && <em className="gl-side">{g.side}</em>}</span>
            <span className="gl-muted">{g.email || '—'}</span>
            <span>{g.party_size || 1}</span>
            <span className="gl-muted">{g.group_name || '—'}</span>
            <span className="gl-lang">{(g.lang || 'en').toUpperCase()}</span>
            <span><button className="gl-x" title="Delete" onClick={() => del(g.id)}>✕</button></span>
          </div>
        ))}
        {!loading && filtered.length === 0 && (
          <p className="gl-empty">{guests.length === 0 ? 'No guests yet — import a CSV or add one above.' : 'No matches.'}</p>
        )}
        {loading && <p className="gl-empty">Loading…</p>}
      </div>

      <style>{css}</style>
    </div>
  );
}

const css = `
  .gl { display: flex; flex-direction: column; gap: 1rem; }
  .gl-bar { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
  .gl-search { max-width: 280px; }
  .gl-count { color: var(--ink-soft); font-size: 0.85rem; font-style: italic; }
  .gl-actions { margin-left: auto; display: flex; gap: 0.6rem; }
  .gl-add { display: grid; grid-template-columns: 1.4fr 1.4fr 0.6fr 1fr 0.7fr auto; gap: 0.6rem; align-items: center; background: var(--cream); border: 1px solid var(--line); padding: 0.9rem; }
  .gl-table { background: var(--cream); border: 1px solid var(--line); }
  .gl-head, .gl-row { display: grid; grid-template-columns: 1.6fr 1.6fr 0.5fr 1.2fr 0.5fr 0.4fr; gap: 0.8rem; padding: 0.8rem 1.2rem; align-items: center; }
  .gl-head { background: var(--ivory-deep); font-family: var(--serif-display); text-transform: uppercase; letter-spacing: 0.1em; font-size: 0.64rem; color: var(--ink-soft); }
  .gl-row { border-top: 1px solid var(--line); font-size: 0.9rem; }
  .gl-muted { color: var(--ink-soft); font-size: 0.84rem; }
  .gl-side { display: inline-block; margin-left: 0.5rem; font-size: 0.68rem; color: var(--gold); text-transform: capitalize; }
  .gl-lang { font-size: 0.74rem; color: var(--gold); }
  .gl-x { background: none; border: none; color: var(--ink-soft); cursor: pointer; font-size: 0.8rem; }
  .gl-x:hover { color: var(--bordeaux); }
  .gl-empty { padding: 2rem; text-align: center; color: var(--gold); font-style: italic; }
  @media (max-width: 720px) {
    .gl-head { display: none; }
    .gl-row { grid-template-columns: 1fr 1fr 0.4fr; }
    .gl-row span:nth-child(2), .gl-row span:nth-child(4) { display: none; }
    .gl-add { grid-template-columns: 1fr 1fr; }
  }
`;
