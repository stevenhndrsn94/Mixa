import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase.js';
import {
  DndContext, useDraggable, useDroppable, PointerSensor, useSensor, useSensors, DragOverlay,
} from '@dnd-kit/core';
import GuestImport from '../components/admin/GuestImport.jsx';
import GuestList from '../components/admin/GuestList.jsx';
import ContentEditor from '../components/admin/ContentEditor.jsx';

/* ============================================================
   AUTH GATE — uses Supabase Auth (email + password).
   Create your couple's login under Authentication → Users.
   ============================================================ */
function useSession() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);
  return session;
}

function Login() {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const signIn = async () => {
    setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
    if (error) setErr(error.message);
    setBusy(false);
  };

  return (
    <div className="admin-login">
      <div className="login-card">
        <h1>Admin</h1>
        <p className="muted">Steven &amp; Stephanie · Planning</p>
        <label>Email</label>
        <input value={email} onChange={(e) => setEmail(e.target.value)} />
        <label>Password</label>
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && signIn()} />
        {err && <p className="err">{err}</p>}
        <button className="btn" onClick={signIn} disabled={busy}>
          {busy ? 'Signing in…' : 'Sign In'}
        </button>
      </div>
      <style>{loginCss}</style>
    </div>
  );
}

/* ============================================================
   DRAGGABLE GUEST CHIP
   ============================================================ */
function GuestChip({ id, label, meal }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id });
  return (
    <div ref={setNodeRef} {...listeners} {...attributes}
      className={`chip ${isDragging ? 'chip--drag' : ''}`}>
      <span>{label}</span>
      {meal && <em className={`chip__meal meal--${meal}`}>{meal}</em>}
    </div>
  );
}

/* ============================================================
   DROPPABLE TABLE
   ============================================================ */
function TableCard({ table, guests, onRename, onCapacity, onDelete }) {
  const { setNodeRef, isOver } = useDroppable({ id: `table-${table.id}` });
  const over = guests.length > table.capacity;
  return (
    <div ref={setNodeRef} className={`table-card ${isOver ? 'table-card--over' : ''} ${over ? 'table-card--full' : ''}`}>
      <div className="table-head">
        <input className="table-name" value={table.name}
          onChange={(e) => onRename(table.id, e.target.value)} />
        <div className="table-cap">
          <span className={over ? 'cap-over' : ''}>{guests.length}</span> /
          <input type="number" min="1" max="20" value={table.capacity}
            onChange={(e) => onCapacity(table.id, Number(e.target.value))} />
          <button className="x" onClick={() => onDelete(table.id)} title="Delete table">✕</button>
        </div>
      </div>
      <div className="table-guests">
        {guests.map((g) => <GuestChip key={g.id} id={g.id} label={g.guest_label} meal={g.meal} />)}
        {guests.length === 0 && <p className="table-empty">Drag guests here</p>}
      </div>
    </div>
  );
}

/* ============================================================
   MAIN DASHBOARD
   ============================================================ */
function Dashboard() {
  const [tab, setTab] = useState('rsvps');
  const [rsvps, setRsvps] = useState([]);
  const [guests, setGuests] = useState([]);
  const [tables, setTables] = useState([]);
  const [seats, setSeats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [seatBy, setSeatBy] = useState('rsvps'); // 'rsvps' | 'invite'
  const [guestKey, setGuestKey] = useState(0);   // bumps to refresh GuestList
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const load = async () => {
    const [{ data: r }, { data: g }, { data: tb }, { data: s }] = await Promise.all([
      supabase.from('rsvps').select('*').order('created_at', { ascending: false }),
      supabase.from('guests').select('*').order('name'),
      supabase.from('tables_config').select('*').order('position'),
      supabase.from('seat_assignments').select('*'),
    ]);
    setRsvps(r || []); setGuests(g || []); setTables(tb || []); setSeats(s || []);
  };
  useEffect(() => { load(); }, []);

  // Build the pool of seatable guests, expanding party_size into individual
  // chips. Source is either "yes" RSVPs (default) or the full invite list.
  // Seat rows are created lazily; rsvp_id distinguishes the two modes so
  // switching never mixes the pools.
  useEffect(() => {
    const existing = new Set(seats.map((s) => s.guest_label));
    const needed = [];
    const addHeads = (count, name, extra) => {
      for (let i = 0; i < count; i++) {
        const label = count > 1 ? `${name} (${i + 1})` : name;
        if (name && !existing.has(label)) {
          needed.push({ guest_label: label, table_id: null, position: 0, ...extra });
          existing.add(label);
        }
      }
    };
    if (seatBy === 'rsvps') {
      rsvps.filter((r) => r.attending).forEach((r) => addHeads(r.party_size, r.name, { rsvp_id: r.id }));
    } else {
      guests.forEach((g) => addHeads(g.party_size || 1, g.name, { rsvp_id: null }));
    }
    if (needed.length) {
      supabase.from('seat_assignments').insert(needed).select().then(({ data }) => {
        if (data) setSeats((prev) => [...prev, ...data]);
      });
    }
  }, [rsvps, guests, seatBy]); // eslint-disable-line

  const stats = useMemo(() => {
    const yes = rsvps.filter((r) => r.attending);
    const heads = yes.reduce((n, r) => n + r.party_size, 0);
    const meals = yes.reduce((acc, r) => {
      if (r.meal) acc[r.meal] = (acc[r.meal] || 0) + r.party_size;
      return acc;
    }, {});
    return { responses: rsvps.length, yes: yes.length, no: rsvps.length - yes.length, heads, meals };
  }, [rsvps]);

  // Show only the seats that belong to the active source so switching
  // "Seat by" never blends RSVP heads with invite-list heads.
  const seatsWithMeal = seats
    .filter((s) => (seatBy === 'rsvps' ? s.rsvp_id != null : s.rsvp_id == null))
    .map((s) => {
      const r = rsvps.find((x) => x.id === s.rsvp_id);
      return { ...s, meal: r?.meal };
    });
  const unassigned = seatsWithMeal.filter((s) => !s.table_id);
  const byTable = (tid) => seatsWithMeal.filter((s) => s.table_id === tid);

  const onDragEnd = async ({ over, active }) => {
    setActiveId(null);
    if (!over) return;
    const seatId = active.id;
    const target = over.id === 'pool' ? null : String(over.id).replace('table-', '');
    setSeats((prev) => prev.map((s) => (s.id === seatId ? { ...s, table_id: target } : s)));
    await supabase.from('seat_assignments').update({ table_id: target }).eq('id', seatId);
  };

  const addTable = async () => {
    const { data } = await supabase.from('tables_config')
      .insert({ name: `Table ${tables.length + 1}`, capacity: 8, position: tables.length })
      .select().single();
    if (data) setTables((t) => [...t, data]);
  };
  const rename = async (id, name) => {
    setTables((t) => t.map((x) => (x.id === id ? { ...x, name } : x)));
    await supabase.from('tables_config').update({ name }).eq('id', id);
  };
  const capacity = async (id, capacity) => {
    setTables((t) => t.map((x) => (x.id === id ? { ...x, capacity } : x)));
    await supabase.from('tables_config').update({ capacity }).eq('id', id);
  };
  const delTable = async (id) => {
    setSeats((prev) => prev.map((s) => (s.table_id === id ? { ...s, table_id: null } : s)));
    setTables((t) => t.filter((x) => x.id !== id));
    await supabase.from('tables_config').delete().eq('id', id);
  };

  const exportCsv = () => {
    const rows = [['Name', 'Email', 'Attending', 'Party', 'Meal', 'Song', 'Message', 'Lang', 'Date']];
    rsvps.forEach((r) => rows.push([
      r.name, r.email || '', r.attending ? 'Yes' : 'No', r.party_size, r.meal || '',
      r.song || '', (r.message || '').replace(/\n/g, ' '), r.lang, new Date(r.created_at).toLocaleString(),
    ]));
    const csv = rows.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'rsvps.csv'; a.click();
  };

  const PoolZone = () => {
    const { setNodeRef, isOver } = useDroppable({ id: 'pool' });
    return (
      <div ref={setNodeRef} className={`pool ${isOver ? 'pool--over' : ''}`}>
        <h3>Unassigned · {unassigned.length}</h3>
        <div className="pool-guests">
          {unassigned.map((g) => <GuestChip key={g.id} id={g.id} label={g.guest_label} meal={g.meal} />)}
          {unassigned.length === 0 && <p className="table-empty">Everyone is seated ✦</p>}
        </div>
      </div>
    );
  };

  const activeGuest = seatsWithMeal.find((s) => s.id === activeId);

  return (
    <div className="admin">
      <header className="admin-bar">
        <div>
          <h1>Steven <span>&amp;</span> Stephanie</h1>
          <p className="muted">Planning Dashboard</p>
        </div>
        <div className="admin-bar__right">
          <nav className="tabs">
            <button className={tab === 'rsvps' ? 'on' : ''} onClick={() => setTab('rsvps')}>RSVPs</button>
            <button className={tab === 'guests' ? 'on' : ''} onClick={() => setTab('guests')}>Guests</button>
            <button className={tab === 'seating' ? 'on' : ''} onClick={() => setTab('seating')}>Seating</button>
            <button className={tab === 'content' ? 'on' : ''} onClick={() => setTab('content')}>Content</button>
          </nav>
          <button className="btn btn--sm" onClick={() => supabase.auth.signOut()}>Sign Out</button>
        </div>
      </header>

      {tab === 'rsvps' && (
        <div className="panel">
          <div className="stats">
            <Stat n={stats.responses} l="Responses" />
            <Stat n={stats.yes} l="Attending" accent />
            <Stat n={stats.no} l="Declined" />
            <Stat n={stats.heads} l="Total Guests" accent />
          </div>
          {Object.keys(stats.meals).length > 0 && (
            <div className="meals">
              {Object.entries(stats.meals).map(([m, n]) => (
                <span key={m} className={`meal-pill meal--${m}`}>{m}: {n}</span>
              ))}
            </div>
          )}
          <div className="table-actions">
            <button className="btn btn--sm" onClick={exportCsv}>Export CSV</button>
            <button className="btn btn--sm btn--ghost" onClick={load}>Refresh</button>
          </div>
          <div className="rsvp-table">
            <div className="rt-head">
              <span>Name</span><span>Status</span><span>Party</span><span>Meal</span><span>Song / Note</span>
            </div>
            {rsvps.map((r) => (
              <div className="rt-row" key={r.id}>
                <span><strong>{r.name}</strong><em>{r.email}</em></span>
                <span className={r.attending ? 'yes' : 'no'}>{r.attending ? 'Yes' : 'No'}</span>
                <span>{r.party_size}</span>
                <span>{r.meal || '—'}</span>
                <span className="rt-note">{[r.song, r.message].filter(Boolean).join(' · ') || '—'}</span>
              </div>
            ))}
            {rsvps.length === 0 && <p className="table-empty" style={{ padding: '2rem' }}>No responses yet.</p>}
          </div>
        </div>
      )}

      {tab === 'guests' && (
        <div className="panel">
          <GuestImport onImported={() => { setGuestKey((k) => k + 1); load(); }} />
          <div style={{ height: '1.6rem' }} />
          <GuestList refreshKey={guestKey} onChange={load} />
        </div>
      )}

      {tab === 'content' && (
        <div className="panel">
          <ContentEditor />
        </div>
      )}

      {tab === 'seating' && (
        <div className="panel">
          <div className="seatby">
            <span>Seat by:</span>
            <div className="tabs">
              <button className={seatBy === 'rsvps' ? 'on' : ''} onClick={() => setSeatBy('rsvps')}>RSVPs</button>
              <button className={seatBy === 'invite' ? 'on' : ''} onClick={() => setSeatBy('invite')}>Invite list</button>
            </div>
          </div>
          <DndContext sensors={sensors} onDragStart={(e) => setActiveId(e.active.id)} onDragEnd={onDragEnd}>
            <PoolZone />
            <div className="table-actions">
              <button className="btn btn--sm" onClick={addTable}>+ Add Table</button>
            </div>
            <div className="tables-grid">
              {tables.map((tb) => (
                <TableCard key={tb.id} table={tb} guests={byTable(tb.id)}
                  onRename={rename} onCapacity={capacity} onDelete={delTable} />
              ))}
            </div>
            {tables.length === 0 && <p className="table-empty" style={{ padding: '2rem' }}>Add a table to begin seating.</p>}
            <DragOverlay>
              {activeGuest && <div className="chip chip--drag"><span>{activeGuest.guest_label}</span></div>}
            </DragOverlay>
          </DndContext>
        </div>
      )}

      <style>{dashCss}</style>
    </div>
  );
}

function Stat({ n, l, accent }) {
  return (
    <div className={`stat ${accent ? 'stat--accent' : ''}`}>
      <span className="stat__n">{n}</span>
      <span className="stat__l">{l}</span>
    </div>
  );
}

export default function Admin() {
  const session = useSession();
  if (session === undefined) return <div className="admin-loading">Loading…</div>;
  if (!session) return <Login />;
  return <Dashboard />;
}

/* ---------- styles ---------- */
const loginCss = `
  .admin-login { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: var(--ivory-deep); }
  .login-card { background: var(--cream); border: 1px solid var(--line); padding: 3rem; width: 360px; max-width: 90vw; }
  .login-card h1 { font-size: 2rem; margin-bottom: 0.2rem; }
  .login-card .muted { color: var(--ink-soft); font-style: italic; margin-bottom: 1.6rem; }
  .login-card label { margin-top: 1rem; }
  .login-card .btn { width: 100%; justify-content: center; margin-top: 1.6rem; }
  .login-card .err { color: var(--bordeaux); margin-top: 0.8rem; font-size: 0.9rem; }
`;

const dashCss = `
  .admin { min-height: 100vh; background: var(--ivory-deep); }
  .admin-loading { min-height: 100vh; display: grid; place-items: center; font-family: var(--serif-display); color: var(--ink-soft); }
  .admin-bar {
    display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem;
    padding: 1.4rem clamp(1rem, 4vw, 2.6rem); background: var(--cream); border-bottom: 1px solid var(--line);
  }
  .admin-bar h1 { font-size: 1.5rem; } .admin-bar h1 span { color: var(--gold); }
  .admin-bar .muted { color: var(--ink-soft); font-style: italic; font-size: 0.85rem; }
  .admin-bar__right { display: flex; align-items: center; gap: 1rem; }
  .tabs { display: flex; border: 1px solid var(--line); border-radius: 999px; overflow: hidden; }
  .tabs button {
    background: none; border: none; cursor: pointer; padding: 0.5rem 1.3rem;
    font-family: var(--serif-display); letter-spacing: 0.1em; text-transform: uppercase; font-size: 0.74rem; color: var(--ink-soft);
  }
  .tabs button.on { background: var(--bordeaux); color: var(--cream); }
  .btn--sm { padding: 0.55rem 1.2rem; font-size: 0.7rem; }
  .panel { padding: clamp(1rem, 4vw, 2.6rem); max-width: 1200px; margin: 0 auto; }

  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin-bottom: 1.4rem; }
  .stat { background: var(--cream); border: 1px solid var(--line); padding: 1.6rem; text-align: center; }
  .stat--accent { border-color: var(--gold); }
  .stat__n { display: block; font-family: var(--serif-display); font-size: 2.4rem; color: var(--bordeaux); }
  .stat__l { font-family: var(--serif-display); text-transform: uppercase; letter-spacing: 0.14em; font-size: 0.66rem; color: var(--gold); }
  .meals { display: flex; gap: 0.6rem; flex-wrap: wrap; margin-bottom: 1.4rem; }
  .meal-pill { font-size: 0.76rem; padding: 0.35rem 0.9rem; border-radius: 999px; background: var(--cream); border: 1px solid var(--line); text-transform: capitalize; }
  .meal--meat { border-color: #a14b3c; color: #a14b3c; }
  .meal--fish { border-color: #3c6ea1; color: #3c6ea1; }
  .meal--veg { border-color: var(--sage); color: var(--sage); }
  .meal--vegan { border-color: #5a8a3c; color: #5a8a3c; }

  .table-actions { display: flex; gap: 0.6rem; margin-bottom: 1.2rem; }
  .seatby { display: flex; align-items: center; gap: 0.8rem; margin-bottom: 1.2rem; }
  .seatby > span { font-family: var(--serif-display); text-transform: uppercase; letter-spacing: 0.1em; font-size: 0.7rem; color: var(--ink-soft); }

  .rsvp-table { background: var(--cream); border: 1px solid var(--line); }
  .rt-head, .rt-row { display: grid; grid-template-columns: 1.6fr 0.7fr 0.5fr 0.7fr 2fr; gap: 0.8rem; padding: 0.9rem 1.2rem; align-items: center; }
  .rt-head { background: var(--ivory-deep); font-family: var(--serif-display); text-transform: uppercase; letter-spacing: 0.1em; font-size: 0.66rem; color: var(--ink-soft); }
  .rt-row { border-top: 1px solid var(--line); font-size: 0.92rem; }
  .rt-row em { display: block; color: var(--ink-soft); font-size: 0.78rem; }
  .rt-row .yes { color: var(--sage); } .rt-row .no { color: var(--bordeaux); }
  .rt-note { color: var(--ink-soft); font-size: 0.82rem; }

  .pool { background: var(--cream); border: 1px dashed var(--gold); padding: 1.2rem; margin-bottom: 1.4rem; transition: background 0.2s; }
  .pool--over { background: #fff8ec; }
  .pool h3 { font-size: 1rem; color: var(--bordeaux); margin-bottom: 0.8rem; }
  .pool-guests, .table-guests { display: flex; flex-wrap: wrap; gap: 0.5rem; min-height: 38px; }

  .chip {
    display: inline-flex; align-items: center; gap: 0.4rem; background: var(--ivory);
    border: 1px solid var(--line); padding: 0.4rem 0.8rem; cursor: grab; font-size: 0.85rem;
    user-select: none; transition: box-shadow 0.2s;
  }
  .chip:hover { box-shadow: var(--shadow-soft); }
  .chip--drag { box-shadow: var(--shadow-soft); background: var(--cream); }
  .chip__meal { font-size: 0.62rem; padding: 0.1rem 0.4rem; border-radius: 999px; border: 1px solid; text-transform: capitalize; font-style: normal; }

  .tables-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1rem; }
  .table-card { background: var(--cream); border: 1px solid var(--line); padding: 1rem; transition: border-color 0.2s, background 0.2s; }
  .table-card--over { border-color: var(--gold); background: #fff8ec; }
  .table-card--full { border-color: var(--bordeaux); }
  .table-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.8rem; }
  .table-name { font-family: var(--serif-display); border: none; background: none; padding: 0.2rem; font-size: 1.05rem; color: var(--bordeaux); width: 55%; }
  .table-cap { display: flex; align-items: center; gap: 0.25rem; font-size: 0.8rem; color: var(--ink-soft); }
  .table-cap input { width: 42px; padding: 0.2rem; text-align: center; }
  .table-cap .cap-over { color: var(--bordeaux); font-weight: 600; }
  .table-cap .x { background: none; border: none; color: var(--ink-soft); cursor: pointer; font-size: 0.75rem; }
  .table-empty { color: var(--gold); font-style: italic; font-size: 0.82rem; }

  @media (max-width: 720px) {
    .stats { grid-template-columns: repeat(2, 1fr); }
    .rt-head { display: none; }
    .rt-row { grid-template-columns: 1fr 1fr; }
  }
`;
