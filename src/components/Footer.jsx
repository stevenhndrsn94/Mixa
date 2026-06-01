import { useLang } from '../i18n/LangContext.jsx';

export default function Footer() {
  const { t } = useLang();
  return (
    <footer className="footer">
      <div className="container">
        <p className="footer__names">Steven <span className="script">&amp;</span> Stephanie</p>
        <p className="footer__date">{t('footer.date')}</p>
        <p className="footer__love">{t('footer.madeWith')} ✦</p>
      </div>
      <style>{`
        .footer { background: var(--bordeaux-deep); color: var(--ivory); text-align: center; padding: 4rem 0; }
        .footer__names { font-family: var(--serif-display); font-size: 2rem; letter-spacing: 0.06em; }
        .footer__names .script { color: var(--gold-light); font-size: 1.4em; }
        .footer__date {
          font-family: var(--serif-display); text-transform: uppercase; letter-spacing: 0.2em;
          font-size: 0.78rem; color: var(--gold-light); margin: 0.8rem 0;
        }
        .footer__love { font-style: italic; opacity: 0.7; font-size: 0.95rem; }
      `}</style>
    </footer>
  );
}
