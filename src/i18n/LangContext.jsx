import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { translations, LANGS } from './translations';
import { supabase } from '../lib/supabase.js';

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const stored = typeof navigator !== 'undefined' ? navigator.language?.slice(0, 2) : 'en';
    return ['en', 'es', 'pt'].includes(stored) ? stored : 'en';
  });

  // DB-backed copy overrides (flat: { en: { 'hero.kicker': '…' }, … })
  // and single-value config (registry URL, countdown date, photo QR…).
  const [overrides, setOverrides] = useState({ en: {}, es: {}, pt: {} });
  const [config, setConfig] = useState({});
  const [contentLoaded, setContentLoaded] = useState(false);
  const mounted = useRef(true);

  const fetchContent = useCallback(async () => {
    const [{ data: content }, { data: cfg }] = await Promise.all([
      supabase.from('site_content').select('lang, key, value'),
      supabase.from('site_config').select('key, value'),
    ]);
    if (!mounted.current) return;
    const next = { en: {}, es: {}, pt: {} };
    (content || []).forEach((row) => {
      if (!next[row.lang]) next[row.lang] = {};
      next[row.lang][row.key] = row.value;
    });
    setOverrides(next);
    const cfgMap = {};
    (cfg || []).forEach((row) => { cfgMap[row.key] = row.value; });
    setConfig(cfgMap);
    setContentLoaded(true);
  }, []);

  useEffect(() => {
    mounted.current = true;
    fetchContent().catch(() => setContentLoaded(true)); // never block the site
    return () => { mounted.current = false; };
  }, [fetchContent]);

  // Resolve a dot-path: override (current lang) → file default → raw path.
  const t = useCallback(
    (path) => {
      const ov = overrides[lang]?.[path];
      if (ov != null && ov !== '') return ov;
      const parts = path.split('.');
      let node = translations[lang];
      for (const p of parts) {
        node = node?.[p];
        if (node == null) return path;
      }
      return node;
    },
    [lang, overrides]
  );

  // Read a single-value config setting with a safe fallback.
  const cfg = useCallback(
    (key, fallback = '') => {
      const v = config[key];
      return v != null && v !== '' ? v : fallback;
    },
    [config]
  );

  return (
    <LangContext.Provider value={{
      lang, setLang, t, cfg, langs: LANGS,
      config, contentLoaded, refreshContent: fetchContent,
    }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used within LangProvider');
  return ctx;
}
