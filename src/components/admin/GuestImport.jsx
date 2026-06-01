import { useMemo, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { parseRecords, guessMapping, GUEST_FIELDS } from '../../lib/csv.js';

const LANGS = ['en', 'es', 'pt'];
const IGNORE = '__ignore__';
const CHUNK = 500;

// ============================================================
//  GuestImport — upload an arbitrary CSV, map its columns onto
//  our canonical guest fields, preview, then batch-insert.
//  Admin-only UI; copy stays English.
// ============================================================
export default function GuestImport({ onImported }) {
  const fileRef = useRef(null);
  const [raw, setRaw] = useState('');          // pasted/loaded CSV text
  const [records, setRecords] = useState([]);  // 2D array of all records
  const [firstRowIsData, setFirstRowIsData] = useState(false);
  const [mapping, setMapping] = useState(null); // { field: headerIndex | null }
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  // Options
  const [defaultLang, setDefaultLang] = useState('en');
  const [defaultParty, setDefaultParty] = useState(1);
  const [mode, setMode] = useState('append');  // append | replace

  // Derive headers + body rows from records, honoring the toggle.
  const { headers, rows } = useMemo(() => {
    if (records.length === 0) return { headers: [], rows: [] };
    if (firstRowIsData) {
      const width = Math.max(...records.map((r) => r.length));
      const synthetic = Array.from({ length: width }, (_, i) => `Column ${i + 1}`);
      return { headers: synthetic, rows: records };
    }
    return { headers: records[0], rows: records.slice(1) };
  }, [records, firstRowIsData]);

  const ingest = (text) => {
    setError(''); setSummary(null); setProgress(null);
    const recs = parseRecords(text);
    if (recs.length === 0) { setError('No rows found in that CSV.'); return; }
    setRaw(text);
    setRecords(recs);
    const hdrs = recs[0] || [];
    setMapping(guessMapping(hdrs));
  };

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => ingest(String(reader.result || ''));
    reader.readAsText(file);
  };

  // Re-guess when the header/data toggle changes the header row.
  const reguess = (nextFirstRowIsData) => {
    setFirstRowIsData(nextFirstRowIsData);
    if (records.length === 0) return;
    const hdrs = nextFirstRowIsData
      ? Array.from({ length: Math.max(...records.map((r) => r.length)) }, (_, i) => `Column ${i + 1}`)
      : records[0];
    setMapping(guessMapping(hdrs));
  };

  const setField = (field, value) => {
    setMapping((m) => ({ ...m, [field]: value === IGNORE ? null : Number(value) }));
  };

  // Build a mapped guest object from a raw row.
  const mapRow = (row) => {
    const get = (field) => {
      const idx = mapping?.[field];
      return idx == null ? '' : (row[idx] ?? '').trim();
    };
    const rawParty = get('party_size');
    const party = Number.parseInt(rawParty, 10);
    const rawLang = get('lang').toLowerCase().slice(0, 2);
    return {
      name: get('name'),
      email: get('email') || null,
      party_size: Number.isFinite(party) && party > 0 ? party : Number(defaultParty) || 1,
      group_name: get('group_name') || null,
      lang: LANGS.includes(rawLang) ? rawLang : defaultLang,
      side: get('side') || null,
      notes: get('notes') || null,
    };
  };

  const preview = useMemo(() => rows.slice(0, 10).map(mapRow), [rows, mapping, defaultLang, defaultParty]);
  const nameMapped = mapping?.name != null;

  const doImport = async () => {
    if (!nameMapped) { setError('Map the “Name” field before importing.'); return; }
    if (mode === 'replace' &&
        !window.confirm('Replace mode deletes the ENTIRE existing guest list, then imports. Continue?')) {
      return;
    }
    setBusy(true); setError(''); setSummary(null);
    try {
      if (mode === 'replace') {
        const { error: delErr } = await supabase.from('guests').delete().not('id', 'is', null);
        if (delErr) throw delErr;
      }
      const mapped = rows.map(mapRow);
      const valid = mapped.filter((g) => g.name && g.name.trim().length > 0);
      const skipped = mapped.length - valid.length;

      let inserted = 0;
      for (let i = 0; i < valid.length; i += CHUNK) {
        const chunk = valid.slice(i, i + CHUNK);
        const { error: insErr } = await supabase.from('guests').insert(chunk);
        if (insErr) throw insErr;
        inserted += chunk.length;
        setProgress({ done: inserted, total: valid.length });
      }
      setSummary({ inserted, skipped });
      setProgress(null);
      // Reset the staged CSV; keep options.
      setRecords([]); setRaw(''); setMapping(null);
      if (fileRef.current) fileRef.current.value = '';
      onImported?.();
    } catch (err) {
      setError(err.message || 'Import failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="gi">
      <div className="gi-card">
        <h3>1 · Upload a CSV</h3>
        <p className="gi-hint">
          Any columns, any order — you’ll map them next. Nothing leaves your browser until you import.
        </p>
        <div className="gi-upload">
          <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onFile} />
          <span className="gi-or">or paste CSV</span>
        </div>
        <textarea
          className="gi-paste"
          rows={3}
          placeholder="Guest Name, E-mail, # in party, Idioma&#10;Ana Rodriguez, ana@mail.com, 2, es"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          onBlur={(e) => e.target.value.trim() && ingest(e.target.value)}
        />
      </div>

      {records.length > 0 && mapping && (
        <>
          <div className="gi-card">
            <h3>2 · Map columns</h3>
            <label className="gi-check">
              <input type="checkbox" checked={firstRowIsData}
                onChange={(e) => reguess(e.target.checked)} />
              First row is data (no header row)
            </label>
            <div className="gi-map">
              {GUEST_FIELDS.map((f) => (
                <div className="gi-map-row" key={f.key}>
                  <span className="gi-field">
                    {f.label}{f.required && <em className="gi-req"> *required</em>}
                  </span>
                  <select
                    value={mapping[f.key] == null ? IGNORE : String(mapping[f.key])}
                    onChange={(e) => setField(f.key, e.target.value)}
                  >
                    <option value={IGNORE}>— ignore —</option>
                    {headers.map((h, i) => (
                      <option key={i} value={i}>{h || `Column ${i + 1}`}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="gi-card">
            <h3>3 · Preview <span className="gi-count">· {rows.length} rows total</span></h3>
            <div className="gi-preview">
              <table>
                <thead>
                  <tr>{GUEST_FIELDS.map((f) => <th key={f.key}>{f.label}</th>)}</tr>
                </thead>
                <tbody>
                  {preview.map((g, i) => (
                    <tr key={i} className={!g.name ? 'gi-blank' : ''}>
                      <td>{g.name || <em>blank — skipped</em>}</td>
                      <td>{g.email}</td>
                      <td>{g.party_size}</td>
                      <td>{g.group_name}</td>
                      <td>{g.lang}</td>
                      <td>{g.side}</td>
                      <td>{g.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="gi-card">
            <h3>4 · Options &amp; import</h3>
            <div className="gi-opts">
              <label>
                Default language
                <select value={defaultLang} onChange={(e) => setDefaultLang(e.target.value)}>
                  {LANGS.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}
                </select>
              </label>
              <label>
                Default party size
                <input type="number" min="1" value={defaultParty}
                  onChange={(e) => setDefaultParty(Number(e.target.value) || 1)} />
              </label>
              <label>
                Mode
                <select value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="append">Append to existing list</option>
                  <option value="replace">Replace existing list</option>
                </select>
              </label>
            </div>
            <p className="gi-hint">Rows with a blank name are skipped automatically.</p>
            <button className="btn" disabled={busy || !nameMapped} onClick={doImport}>
              {busy ? 'Importing…' : `Import ${rows.length} rows`}
            </button>
            {progress && (
              <p className="gi-progress">Imported {progress.done} / {progress.total}…</p>
            )}
          </div>
        </>
      )}

      {summary && (
        <p className="gi-summary">
          ✓ Imported {summary.inserted} guest{summary.inserted === 1 ? '' : 's'}
          {summary.skipped > 0 && <> · Skipped {summary.skipped} blank row{summary.skipped === 1 ? '' : 's'}</>}
        </p>
      )}
      {error && <p className="gi-error">{error}</p>}

      <style>{css}</style>
    </div>
  );
}

const css = `
  .gi { display: flex; flex-direction: column; gap: 1.2rem; }
  .gi-card { background: var(--cream); border: 1px solid var(--line); padding: 1.4rem 1.6rem; }
  .gi-card h3 { font-size: 1.15rem; color: var(--bordeaux); margin-bottom: 0.5rem; }
  .gi-count { color: var(--ink-soft); font-size: 0.85rem; font-family: var(--serif-body); }
  .gi-hint { color: var(--ink-soft); font-size: 0.85rem; margin: 0.3rem 0 0.9rem; }
  .gi-upload { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
  .gi-upload input[type=file] { width: auto; border: none; padding: 0; background: none; }
  .gi-or { color: var(--ink-soft); font-size: 0.8rem; font-style: italic; }
  .gi-paste { margin-top: 0.8rem; font-family: ui-monospace, monospace; font-size: 0.82rem; }
  .gi-check { display: flex; align-items: center; gap: 0.5rem; font-family: var(--serif-body); text-transform: none; letter-spacing: 0; color: var(--ink); margin-bottom: 1rem; }
  .gi-check input { width: auto; }
  .gi-map { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 0.8rem; }
  .gi-map-row { display: flex; flex-direction: column; gap: 0.3rem; }
  .gi-field { font-family: var(--serif-display); font-size: 0.78rem; letter-spacing: 0.06em; color: var(--ink-soft); }
  .gi-req { color: var(--bordeaux); font-style: italic; font-size: 0.72rem; }
  .gi-preview { overflow-x: auto; }
  .gi-preview table { border-collapse: collapse; width: 100%; font-size: 0.82rem; }
  .gi-preview th, .gi-preview td { border: 1px solid var(--line); padding: 0.4rem 0.6rem; text-align: left; white-space: nowrap; }
  .gi-preview th { background: var(--ivory-deep); font-family: var(--serif-display); text-transform: uppercase; letter-spacing: 0.08em; font-size: 0.64rem; color: var(--ink-soft); }
  .gi-blank td { color: var(--bordeaux); opacity: 0.7; }
  .gi-opts { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 1rem; margin-bottom: 0.6rem; }
  .gi-opts label { display: flex; flex-direction: column; gap: 0.3rem; }
  .gi-progress { color: var(--gold); margin-top: 0.8rem; font-style: italic; }
  .gi-summary { background: #f1f6ec; border: 1px solid var(--sage); color: #4a6b35; padding: 0.9rem 1.2rem; font-size: 0.95rem; }
  .gi-error { background: #fbeef0; border: 1px solid var(--bordeaux); color: var(--bordeaux); padding: 0.9rem 1.2rem; font-size: 0.9rem; }
`;
