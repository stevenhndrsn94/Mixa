import { useLang } from '../i18n/LangContext.jsx';
import Reveal from './Reveal.jsx';

export default function Travel() {
  const { t } = useLang();
  const cards = [
    { icon: '✈', title: t('travel.flightsTitle'), body: t('travel.flightsBody') },
    { icon: '☖', title: t('travel.stayTitle'), body: t('travel.stayBody') },
    { icon: '◈', title: t('travel.gettingAroundTitle'), body: t('travel.gettingAroundBody') },
  ];

  return (
    <section id="travel" className="travel section">
      <div className="container">
        <Reveal className="section__head">
          <p className="eyebrow">{t('travel.eyebrow')}</p>
          <h2>{t('travel.title')}</h2>
          <div className="divider">✦</div>
        </Reveal>

        <div className="travel__grid">
          {cards.map((c, i) => (
            <Reveal key={i} delay={0.1 * i} className="travel__card">
              <span className="travel__icon">{c.icon}</span>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </Reveal>
          ))}
        </div>
      </div>

      <style>{`
        .travel { background: var(--cream); }
        .travel__grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2rem; }
        .travel__card { text-align: center; padding: 1rem; }
        .travel__icon {
          display: inline-flex; align-items: center; justify-content: center;
          width: 72px; height: 72px; border-radius: 50%; border: 1px solid var(--gold);
          color: var(--bordeaux); font-size: 1.8rem; margin-bottom: 1.4rem;
        }
        .travel__card h3 { font-size: 1.5rem; margin-bottom: 0.7rem; color: var(--bordeaux); }
        .travel__card p { color: var(--ink-soft); max-width: 320px; margin: 0 auto; }
        @media (max-width: 760px) { .travel__grid { grid-template-columns: 1fr; gap: 2.6rem; } }
      `}</style>
    </section>
  );
}
