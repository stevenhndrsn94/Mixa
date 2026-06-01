import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useLang } from '../i18n/LangContext.jsx';

// Fallback countdown target; overridden by the editable `weddingDate` config.
const DEFAULT_WEDDING_DATE = '2026-06-27T17:00:00+02:00';

function useCountdown(target) {
  const ts = useMemo(() => {
    const d = new Date(target);
    return Number.isNaN(d.getTime()) ? new Date(DEFAULT_WEDDING_DATE) : d;
  }, [target]);
  const [t, setT] = useState(() => ts - new Date());
  useEffect(() => {
    setT(ts - new Date());
    const id = setInterval(() => setT(ts - new Date()), 1000);
    return () => clearInterval(id);
  }, [ts]);
  const clamp = Math.max(0, t);
  return {
    days: Math.floor(clamp / 86400000),
    hours: Math.floor((clamp / 3600000) % 24),
    minutes: Math.floor((clamp / 60000) % 60),
    seconds: Math.floor((clamp / 1000) % 60),
  };
}

export default function Hero() {
  const { t, cfg } = useLang();
  const c = useCountdown(cfg('weddingDate', DEFAULT_WEDDING_DATE));
  const units = [
    [c.days, t('countdown.days')], [c.hours, t('countdown.hours')],
    [c.minutes, t('countdown.minutes')], [c.seconds, t('countdown.seconds')],
  ];

  return (
    <section className="hero">
      <div className="hero__veil" />
      <div className="hero__content">
        <motion.p className="eyebrow" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
          {t('hero.kicker')}
        </motion.p>

        <motion.h1 className="hero__names"
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.15 }}>
          Steven <span className="script">{t('hero.and')}</span> Stephanie
        </motion.h1>

        <motion.div className="divider" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.5 }}>
          ✦
        </motion.div>

        <motion.p className="hero__date"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.6 }}>
          {t('hero.date')}
        </motion.p>

        <motion.div className="hero__count"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.75 }}>
          {units.map(([v, label], i) => (
            <div className="count__unit" key={i}>
              <span className="count__num">{String(v).padStart(2, '0')}</span>
              <span className="count__label">{label}</span>
            </div>
          ))}
        </motion.div>

        <motion.button className="btn"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.9 }}
          onClick={() => document.getElementById('rsvp')?.scrollIntoView({ behavior: 'smooth' })}>
          {t('hero.cta')}
        </motion.button>
      </div>

      <style>{`
        .hero {
          min-height: 100vh; position: relative;
          display: flex; align-items: center; justify-content: center;
          text-align: center; overflow: hidden;
          background:
            radial-gradient(ellipse at 50% 0%, rgba(176,141,87,0.12), transparent 60%),
            linear-gradient(180deg, var(--ivory) 0%, var(--ivory-deep) 100%);
        }
        .hero__veil {
          position: absolute; inset: 0;
          background-image:
            repeating-linear-gradient(45deg, transparent, transparent 38px, rgba(176,141,87,0.04) 38px, rgba(176,141,87,0.04) 39px);
          pointer-events: none;
        }
        .hero__content { position: relative; z-index: 2; padding: 0 24px; }
        .hero__names {
          font-size: clamp(3rem, 9vw, 6.5rem); margin: 1rem 0 1.4rem; letter-spacing: 0.02em;
        }
        .hero__names .script { font-size: 1.15em; display: inline-block; margin: 0 0.1em; }
        .hero__date {
          font-family: var(--serif-display); letter-spacing: 0.22em; text-transform: uppercase;
          font-size: 0.92rem; color: var(--ink-soft); margin: 1.4rem 0 2.4rem;
        }
        .divider { margin: 1rem auto; }
        .hero__count { display: flex; gap: clamp(1rem, 4vw, 2.6rem); justify-content: center; margin-bottom: 2.6rem; }
        .count__unit { display: flex; flex-direction: column; gap: 0.4rem; min-width: 56px; }
        .count__num { font-family: var(--serif-display); font-size: clamp(1.8rem, 5vw, 2.8rem); color: var(--bordeaux); }
        .count__label {
          font-family: var(--serif-display); text-transform: uppercase; letter-spacing: 0.18em;
          font-size: 0.62rem; color: var(--gold);
        }
      `}</style>
    </section>
  );
}
