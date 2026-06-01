import { useLang } from '../i18n/LangContext.jsx';
import Reveal from './Reveal.jsx';

export default function Story() {
  const { t } = useLang();
  const milestones = [1, 2, 3].map((n) => ({
    title: t(`story.milestone${n}Title`),
    body: t(`story.milestone${n}Body`),
  }));

  return (
    <section id="story" className="story section">
      <div className="container">
        <Reveal className="section__head">
          <p className="eyebrow">{t('story.eyebrow')}</p>
          <h2>{t('story.title')}</h2>
          <div className="divider">✦</div>
        </Reveal>

        <Reveal delay={0.1}>
          <p className="story__lead">{t('story.body')}</p>
        </Reveal>

        <div className="timeline">
          {milestones.map((m, i) => (
            <Reveal key={i} delay={0.1 * i} className="tl__item">
              <div className="tl__dot" />
              <div className="tl__card">
                <h3>{m.title}</h3>
                <p>{m.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      <style>{`
        .section { padding: clamp(5rem, 12vw, 9rem) 0; }
        .section__head { text-align: center; margin-bottom: 3rem; }
        .section__head h2 { font-size: clamp(2.2rem, 6vw, 3.6rem); margin: 0.8rem 0 1rem; }
        .story { background: var(--cream); }
        .story__lead {
          max-width: 680px; margin: 0 auto 4rem; text-align: center;
          font-size: 1.25rem; color: var(--ink-soft); font-style: italic;
        }
        .timeline { position: relative; max-width: 720px; margin: 0 auto; }
        .timeline::before {
          content: ''; position: absolute; left: 11px; top: 8px; bottom: 8px; width: 1px;
          background: linear-gradient(var(--gold-light), transparent);
        }
        .tl__item { position: relative; padding-left: 3.4rem; margin-bottom: 2.6rem; }
        .tl__dot {
          position: absolute; left: 4px; top: 6px; width: 16px; height: 16px; border-radius: 50%;
          background: var(--cream); border: 2px solid var(--gold);
        }
        .tl__card h3 { font-size: 1.5rem; color: var(--bordeaux); margin-bottom: 0.3rem; }
        .tl__card p { color: var(--ink-soft); }
      `}</style>
    </section>
  );
}
