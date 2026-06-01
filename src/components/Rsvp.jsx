import { useState } from 'react';
import { useLang } from '../i18n/LangContext.jsx';
import { supabase } from '../lib/supabase.js';
import Reveal from './Reveal.jsx';

export default function Rsvp() {
  const { t, lang } = useLang();
  const [form, setForm] = useState({
    name: '', email: '', attending: 'yes', party_size: 1, meal: 'meat', song: '', message: '',
  });
  const [status, setStatus] = useState('idle'); // idle | sending | done | error

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async () => {
    setStatus('sending');
    const { error } = await supabase.from('rsvps').insert({
      name: form.name,
      email: form.email || null,
      attending: form.attending === 'yes',
      party_size: Number(form.party_size),
      meal: form.attending === 'yes' ? form.meal : null,
      song: form.song || null,
      message: form.message || null,
      lang,
    });
    setStatus(error ? 'error' : 'done');
  };

  if (status === 'done') {
    return (
      <section id="rsvp" className="rsvp section">
        <div className="container rsvp__thanks">
          <Reveal>
            <div className="divider">✦</div>
            <h2>{form.attending === 'yes' ? t('rsvp.thanksYes') : t('rsvp.thanksNo')}</h2>
            <div className="divider">✦</div>
          </Reveal>
        </div>
        <style>{thanksCss}</style>
      </section>
    );
  }

  return (
    <section id="rsvp" className="rsvp section">
      <div className="container">
        <Reveal className="section__head">
          <p className="eyebrow">{t('rsvp.eyebrow')}</p>
          <h2>{t('rsvp.title')}</h2>
          <p className="rsvp__sub">{t('rsvp.subtitle')}</p>
          <div className="divider">✦</div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="rsvp__form">
            <div className="field">
              <label>{t('rsvp.name')}</label>
              <input value={form.name} onChange={set('name')} />
            </div>
            <div className="field">
              <label>{t('rsvp.email')}</label>
              <input type="email" value={form.email} onChange={set('email')} />
            </div>
            <div className="field">
              <label>{t('rsvp.attending')}</label>
              <select value={form.attending} onChange={set('attending')}>
                <option value="yes">{t('rsvp.yes')}</option>
                <option value="no">{t('rsvp.no')}</option>
              </select>
            </div>

            {form.attending === 'yes' && (
              <>
                <div className="field">
                  <label>{t('rsvp.guests')}</label>
                  <input type="number" min="1" max="12" value={form.party_size} onChange={set('party_size')} />
                </div>
                <div className="field">
                  <label>{t('rsvp.meal')}</label>
                  <select value={form.meal} onChange={set('meal')}>
                    <option value="meat">{t('rsvp.meatOpt')}</option>
                    <option value="fish">{t('rsvp.fishOpt')}</option>
                    <option value="veg">{t('rsvp.vegOpt')}</option>
                    <option value="vegan">{t('rsvp.veganOpt')}</option>
                  </select>
                </div>
                <div className="field">
                  <label>{t('rsvp.song')}</label>
                  <input value={form.song} onChange={set('song')} />
                </div>
              </>
            )}

            <div className="field field--full">
              <label>{t('rsvp.message')}</label>
              <textarea rows={3} value={form.message} onChange={set('message')} />
            </div>

            {status === 'error' && <p className="rsvp__err">{t('rsvp.error')}</p>}

            <div className="field--full rsvp__actions">
              <button className="btn" onClick={submit} disabled={status === 'sending' || !form.name}>
                {status === 'sending' ? t('rsvp.sending') : t('rsvp.submit')}
              </button>
            </div>
          </div>
        </Reveal>
      </div>

      <style>{`
        .rsvp { background: var(--ivory); }
        .rsvp__sub { color: var(--ink-soft); font-style: italic; margin-top: 0.6rem; }
        .rsvp__form {
          max-width: 720px; margin: 0 auto; background: var(--cream);
          border: 1px solid var(--line); padding: clamp(1.6rem, 5vw, 3rem);
          display: grid; grid-template-columns: 1fr 1fr; gap: 1.4rem;
        }
        .field--full { grid-column: 1 / -1; }
        .rsvp__actions { text-align: center; margin-top: 0.6rem; }
        .rsvp__err { grid-column: 1 / -1; color: var(--bordeaux); text-align: center; }
        .btn:disabled { opacity: 0.5; cursor: not-allowed; }
        @media (max-width: 620px) { .rsvp__form { grid-template-columns: 1fr; } }
      `}</style>
    </section>
  );
}

const thanksCss = `
  .rsvp { background: var(--ivory); }
  .rsvp__thanks { text-align: center; max-width: 680px; }
  .rsvp__thanks h2 { font-size: clamp(1.8rem, 5vw, 2.8rem); color: var(--bordeaux); margin: 1.4rem 0; line-height: 1.3; }
`;
