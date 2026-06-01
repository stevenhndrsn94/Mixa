import { useLang } from '../i18n/LangContext.jsx';
import Reveal from './Reveal.jsx';

// Default registry link; overridden by the editable `registryUrl` config.
const DEFAULT_REGISTRY_URL = 'https://www.myregistry.com';

export default function Registry() {
  const { t, cfg } = useLang();
  const registryUrl = cfg('registryUrl', DEFAULT_REGISTRY_URL);
  return (
    <section id="registry" className="registry section">
      <div className="container">
        <Reveal className="registry__inner">
          <p className="eyebrow">{t('registry.eyebrow')}</p>
          <h2>{t('registry.title')}</h2>
          <div className="divider">✦</div>
          <p className="registry__body">{t('registry.body')}</p>
          <a className="btn btn--ghost" href={registryUrl} target="_blank" rel="noreferrer">
            {t('registry.cta')}
          </a>
        </Reveal>
      </div>

      <style>{`
        .registry {
          background:
            radial-gradient(ellipse at 50% 100%, rgba(110,20,35,0.06), transparent 60%),
            var(--cream);
        }
        .registry__inner { text-align: center; max-width: 640px; margin: 0 auto; }
        .registry__body { color: var(--ink-soft); font-size: 1.15rem; margin: 1.6rem 0 2.4rem; }
      `}</style>
    </section>
  );
}
