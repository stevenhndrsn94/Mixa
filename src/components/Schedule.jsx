import { useLang } from '../i18n/LangContext.jsx';
import Reveal from './Reveal.jsx';

export default function Schedule() {
  const { t } = useLang();
  const events = [1, 2, 3, 4].map((n) => ({
    title: t(`schedule.e${n}Title`),
    time: t(`schedule.e${n}Time`),
    desc: t(`schedule.e${n}Desc`),
  }));

  return (
    <section id="schedule" className="schedule section">
      <div className="container">
        <Reveal className="section__head">
          <p className="eyebrow">{t('schedule.eyebrow')}</p>
          <h2>{t('schedule.title')}</h2>
          <div className="divider">✦</div>
        </Reveal>

        <div className="sched__grid">
          {events.map((e, i) => (
            <Reveal key={i} delay={0.08 * i} className="sched__card">
              <span className="sched__num">{String(i + 1).padStart(2, '0')}</span>
              <h3>{e.title}</h3>
              <p className="sched__time">{e.time}</p>
              <p className="sched__desc">{e.desc}</p>
            </Reveal>
          ))}
        </div>
      </div>

      <style>{`
        .schedule { background: var(--ivory); }
        .sched__grid {
          display: grid; grid-template-columns: repeat(2, 1fr); gap: 1.6rem; max-width: 880px; margin: 0 auto;
        }
        .sched__card {
          background: var(--cream); border: 1px solid var(--line); padding: 2.4rem 2rem;
          position: relative; transition: transform 0.3s, box-shadow 0.3s;
        }
        .sched__card:hover { transform: translateY(-4px); box-shadow: var(--shadow-soft); }
        .sched__num {
          font-family: var(--serif-display); font-size: 2.6rem; color: var(--ivory-deep);
          position: absolute; top: 1rem; right: 1.4rem;
        }
        .sched__card h3 { font-size: 1.6rem; color: var(--bordeaux); margin-bottom: 0.4rem; }
        .sched__time {
          font-family: var(--serif-display); letter-spacing: 0.12em; text-transform: uppercase;
          font-size: 0.78rem; color: var(--gold); margin-bottom: 0.8rem;
        }
        .sched__desc { color: var(--ink-soft); }
        @media (max-width: 680px) { .sched__grid { grid-template-columns: 1fr; } }
      `}</style>
    </section>
  );
}
