import { useState, useEffect } from 'react';
import { useLang } from '../i18n/LangContext.jsx';

export default function Navbar() {
  const { t, lang, setLang, langs } = useLang();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    ['story', 'Our Story'], ['schedule', 'Schedule'], ['travel', 'Travel'],
    ['rsvp', 'RSVP'], ['registry', 'Registry'], ['photos', 'Photos'],
  ];

  const go = (id) => {
    setOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className={`nav ${scrolled ? 'nav--solid' : ''}`}>
      <div className="nav__inner container">
        <button className="nav__brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          S <span>&amp;</span> S
        </button>

        <nav className={`nav__links ${open ? 'nav__links--open' : ''}`}>
          {links.map(([id]) => (
            <button key={id} onClick={() => go(id)}>{t(`nav.${id}`)}</button>
          ))}
        </nav>

        <div className="nav__right">
          <div className="lang">
            {langs.map((l) => (
              <button
                key={l.code}
                className={lang === l.code ? 'lang--active' : ''}
                onClick={() => setLang(l.code)}
              >
                {l.label}
              </button>
            ))}
          </div>
          <button className="nav__burger" onClick={() => setOpen(!open)} aria-label="Menu">
            <span /><span /><span />
          </button>
        </div>
      </div>

      <style>{`
        .nav {
          position: fixed; top: 0; left: 0; right: 0; z-index: 100;
          transition: background 0.4s ease, box-shadow 0.4s ease, padding 0.4s ease;
          padding: 1.4rem 0;
        }
        .nav--solid {
          background: rgba(247, 243, 236, 0.94);
          backdrop-filter: blur(10px);
          box-shadow: 0 1px 0 var(--line);
          padding: 0.7rem 0;
        }
        .nav__inner { display: flex; align-items: center; justify-content: space-between; }
        .nav__brand {
          font-family: var(--serif-display); font-size: 1.5rem; letter-spacing: 0.1em;
          background: none; border: none; cursor: pointer; color: var(--ink);
        }
        .nav__brand span { color: var(--gold); margin: 0 0.15rem; }
        .nav__links { display: flex; gap: 1.8rem; }
        .nav__links button {
          background: none; border: none; cursor: pointer;
          font-family: var(--serif-display); font-size: 0.82rem;
          letter-spacing: 0.16em; text-transform: uppercase; color: var(--ink-soft);
          position: relative; padding: 0.2rem 0; transition: color 0.2s;
        }
        .nav__links button::after {
          content: ''; position: absolute; bottom: -2px; left: 0; width: 0; height: 1px;
          background: var(--gold); transition: width 0.3s ease;
        }
        .nav__links button:hover { color: var(--bordeaux); }
        .nav__links button:hover::after { width: 100%; }
        .nav__right { display: flex; align-items: center; gap: 1.2rem; }
        .lang { display: flex; gap: 0.2rem; border: 1px solid var(--line); border-radius: 999px; padding: 0.2rem; }
        .lang button {
          background: none; border: none; cursor: pointer; padding: 0.25rem 0.6rem;
          font-family: var(--serif-display); font-size: 0.72rem; letter-spacing: 0.08em;
          color: var(--ink-soft); border-radius: 999px; transition: all 0.2s;
        }
        .lang button.lang--active { background: var(--bordeaux); color: var(--cream); }
        .nav__burger { display: none; flex-direction: column; gap: 4px; background: none; border: none; cursor: pointer; }
        .nav__burger span { width: 22px; height: 1.5px; background: var(--ink); display: block; }

        @media (max-width: 860px) {
          .nav__links {
            position: absolute; top: 100%; left: 0; right: 0;
            background: var(--ivory); flex-direction: column; gap: 0;
            max-height: 0; overflow: hidden; transition: max-height 0.4s ease;
            box-shadow: var(--shadow-soft);
          }
          .nav__links--open { max-height: 420px; }
          .nav__links button { padding: 1rem 28px; text-align: left; border-bottom: 1px solid var(--line); }
          .nav__burger { display: flex; }
        }
      `}</style>
    </header>
  );
}
