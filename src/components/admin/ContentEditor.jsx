import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { translations } from '../../i18n/translations.js';
import { EDITABLE_GROUPS, EDITABLE_KEYS } from '../../i18n/editableKeys.js';

const LANGS = ['en', 'es', 'pt'];

// Non-translated, single-value settings stored in site_config.
const CONFIG_FIELDS = [
  { key: 'weddingDate', label: 'Countdown date (ISO, e.g. 2026-06-27T17:00:00+02:00)', placeholder: '2026-06-27T17:00:00+02:00' },
  { key: 'registryUrl', label: 'Registry link (MyRegistry / Zola / Honeyfund)', placeholder: 'https://www.myregistry.com/...' },
  { key: 'photoShareUrl', label: 'Guest photo-share link (Dearest / Wedibox)', placeholder: 'https://...' },
  { key: 'photoShareQrUrl', label: 'Photo-share QR image URL', placeholder: 'https://.../qr.png' },
];

function defaultFor(lang, key) {
  const parts = key.split('.');
  let node = translations[lang];
  for (const p of parts) node = node?.[p];
  return node == null ? '' : node;
}

// ============================================================
//  ContentEditor — edit nearly all public-site copy per language,
//  plus the promoted config settings. Debounced autosave to
//  site_content (per lang+key) and site_config (per key).
// ============================================================
export default function ContentEditor({ onSaved }) {
  const [lang, setLang] = useState('en');
  const [overrides, setOverrides] = useState({ en: {}, es: {}, pt: {} });
  const [config, setConfig] = useState({});
  const [saved, setSaved] = useState(null); // transient "saved ✓" key
  const [loading, setLoading] = useState(true);
  const timers = useRef({});

  const load = async () => {
    const [{ data: content }, { data: cfg }] = await Promise.all([
      supabase.from('site_content').select('lang, key, value'),
      supabase.from('site_config').select('key, value'),
    ]);
    const next = { en: {}, es: {}, pt: {} };
    (content || []).forEach((r) => { (next[r.lang] ||= {})[r.key] = r.value; });
    setOverrides(next);
    const cfgMap = {};
    (cfg || []).forEach((r) => { cfgMap[r.key] = r.value; });
    setConfig(cfgMap);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const flashSaved = (id) => {
    setSaved(id);
    setTimeout(() => setSaved((s) => (s === id ? null : s)), 1400);
  };

  // ---- copy fields (site_content) ----
  const effective = (key) => {
    const ov = overrides[lang]?.[key];
    return ov != null ? ov : defaultFor(lang, key);
  };
  const isModified = (key) => overrides[lang]?.[key] != null;

  const onEdit = (key, value) => {
    setOverrides((o) => ({ ...o, [lang]: { ...o[lang], [key]: value } }));
    const tid = `${lang}:${key}`;
    clearTimeout(timers.current[tid]);
    timers.current[tid] = setTimeout(async () => {
      await supabase.from('site_content').upsert(
        { lang, key, value, updated_at: new Date().toISOString() },
        { onConflict: 'lang,key' }
      );
      flashSaved(tid);
      onSaved?.();
    }, 600);
  };

  const resetField = async (key) => {
    setOverrides((o) => {
      const copy = { ...o[lang] }; delete copy[key];
      return { ...o, [lang]: copy };
    });
    await supabase.from('site_content').delete().eq('lang', lang).eq('key', key);
    flashSaved(`${lang}:${key}`);
    onSaved?.();
  };

  const copyFromEnglish = async () => {
    if (lang === 'en') return;
    if (!window.confirm(`Copy ALL English values into ${lang.toUpperCase()} as a starting point? You can edit them after.`)) return;
    const rows = EDITABLE_KEYS.map((key) => ({
      lang, key, value: String(defaultForEffective('en', key)), updated_at: new Date().toISOString(),
    }));
    await supabase.from('site_content').upsert(rows, { onConflict: 'lang,key' });
    await load();
    flashSaved('bulk');
    onSaved?.();
  };
  // English effective value (override if the couple already edited EN, else file default).
  const defaultForEffective = (l, key) => {
    const ov = overrides[l]?.[key];
    return ov != null ? ov : defaultFor(l, key);
  };

  // ---- config fields (site_config) ----
  const onConfigEdit = (key, value) => {
    setConfig((c) => ({ ...c, [key]: value }));
    const tid = `cfg:${key}`;
    clearTimeout(timers.current[tid]);
    timers.current[tid] = setTimeout(async () => {
      await supabase.from('site_config').upsert(
        { key, value, updated_at: new Date().toISOString() },
        { onConflict: 'key' }
      );
      flashSaved(tid);
      onSaved?.();
    }, 600);
  };

  const modifiedCount = useMemo(
    () => EDITABLE_KEYS.filter((k) => overrides[lang]?.[k] != null).length,
    [overrides, lang]
  );

  if (loading) return <p className="ce-loading">Loading content…</p>;

  return (
    <div className="ce">
      <div className="ce-bar">
        <div className="ce-langs">
          {LANGS.map((l) => (
            <button key={l} className={l === lang ? 'on' : ''} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
          ))}
        </div>
        <span className="ce-meta">{modifiedCount} customized in {lang.toUpperCase()}</span>
        <div className="ce-bar__right">
          {lang !== 'en' && <button className="btn btn--sm btn--ghost" onClick={copyFromEnglish}>Copy EN → {lang.toUpperCase()}</button>}
          <a className="btn btn--sm btn--ghost" href="/" target="_blank" rel="noreferrer">View site ↗</a>
        </div>
      </div>

      {/* Config / settings (shared across languages) */}
      <section className="ce-group">
        <h3>Settings <span className="ce-grouphint">· shared across all languages</span></h3>
        <div className="ce-fields">
          {CONFIG_FIELDS.map((f) => (
            <div className="ce-field" key={f.key}>
              <div className="ce-label">
                <span>{f.label}</span>
                {config[f.key] != null && config[f.key] !== '' && <em className="ce-mod">edited</em>}
                {saved === `cfg:${f.key}` && <em className="ce-saved">saved ✓</em>}
              </div>
              <input value={config[f.key] || ''} placeholder={f.placeholder}
                onChange={(e) => onConfigEdit(f.key, e.target.value)} />
            </div>
          ))}
        </div>
      </section>

      {/* Copy groups */}
      {EDITABLE_GROUPS.map((g) => (
        <section className="ce-group" key={g.group}>
          <h3>{g.label}</h3>
          <div className="ce-fields">
            {g.fields.map((f) => {
              const tid = `${lang}:${f.key}`;
              return (
                <div className="ce-field" key={f.key}>
                  <div className="ce-label">
                    <span>{f.label}</span>
                    {isModified(f.key) && <em className="ce-mod">modified</em>}
                    {saved === tid && <em className="ce-saved">saved ✓</em>}
                    {isModified(f.key) && (
                      <button className="ce-reset" onClick={() => resetField(f.key)}>reset</button>
                    )}
                  </div>
                  {f.multiline ? (
                    <textarea rows={3} value={effective(f.key)} onChange={(e) => onEdit(f.key, e.target.value)} />
                  ) : (
                    <input value={effective(f.key)} onChange={(e) => onEdit(f.key, e.target.value)} />
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}

      <style>{css}</style>
    </div>
  );
}

const css = `
  .ce { display: flex; flex-direction: column; gap: 1.2rem; }
  .ce-loading { padding: 2rem; color: var(--gold); font-style: italic; }
  .ce-bar { position: sticky; top: 0; z-index: 5; display: flex; align-items: center; gap: 1rem; flex-wrap: wrap;
    background: var(--ivory-deep); padding: 0.8rem 0; border-bottom: 1px solid var(--line); }
  .ce-langs { display: flex; border: 1px solid var(--line); border-radius: 999px; overflow: hidden; }
  .ce-langs button { background: none; border: none; cursor: pointer; padding: 0.45rem 1.1rem;
    font-family: var(--serif-display); letter-spacing: 0.1em; font-size: 0.72rem; color: var(--ink-soft); }
  .ce-langs button.on { background: var(--bordeaux); color: var(--cream); }
  .ce-meta { color: var(--ink-soft); font-size: 0.82rem; font-style: italic; }
  .ce-bar__right { margin-left: auto; display: flex; gap: 0.6rem; }
  .ce-group { background: var(--cream); border: 1px solid var(--line); padding: 1.4rem 1.6rem; }
  .ce-group h3 { font-size: 1.15rem; color: var(--bordeaux); margin-bottom: 1rem; }
  .ce-grouphint { font-family: var(--serif-body); font-size: 0.82rem; color: var(--ink-soft); font-style: italic; }
  .ce-fields { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 1rem; }
  .ce-field { display: flex; flex-direction: column; gap: 0.3rem; }
  .ce-label { display: flex; align-items: center; gap: 0.6rem; font-family: var(--serif-display);
    font-size: 0.74rem; letter-spacing: 0.05em; color: var(--ink-soft); }
  .ce-mod { color: var(--gold); font-style: normal; font-size: 0.66rem; text-transform: uppercase; letter-spacing: 0.08em; }
  .ce-saved { color: var(--sage); font-style: normal; font-size: 0.7rem; }
  .ce-reset { margin-left: auto; background: none; border: none; cursor: pointer; color: var(--bordeaux);
    font-size: 0.7rem; text-decoration: underline; }
`;
