import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLang } from '../i18n/LangContext.jsx';
import { supabase } from '../lib/supabase.js';
import Reveal from './Reveal.jsx';

// Curated slideshow: reads images from the public "gallery" bucket.
// You upload these yourself (admin/dashboard) — these are the hand-picked
// photos, NOT open guest uploads (that's the QR section below).
export default function Gallery() {
  const { t, cfg } = useLang();
  const qrUrl = cfg('photoShareQrUrl', '');
  const shareUrl = cfg('photoShareUrl', '');
  const [photos, setPhotos] = useState([]);
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.storage.from('gallery').list('', {
        sortBy: { column: 'name', order: 'asc' },
      });
      if (error || !data) return;
      const imgs = data
        .filter((f) => /\.(jpe?g|png|webp|gif)$/i.test(f.name))
        .map((f) => supabase.storage.from('gallery').getPublicUrl(f.name).data.publicUrl);
      setPhotos(imgs);
    })();
  }, []);

  // autoplay
  useEffect(() => {
    if (!photos.length || lightbox) return;
    const id = setInterval(() => setActive((a) => (a + 1) % photos.length), 4500);
    return () => clearInterval(id);
  }, [photos, lightbox]);

  const go = useCallback((dir) => {
    setActive((a) => (a + dir + photos.length) % photos.length);
  }, [photos.length]);

  return (
    <section id="photos" className="gallery section">
      <div className="container">
        <Reveal className="section__head">
          <p className="eyebrow">{t('photos.eyebrow')}</p>
          <h2>{t('photos.title')}</h2>
          <div className="divider">✦</div>
        </Reveal>

        {photos.length > 0 ? (
          <Reveal delay={0.1}>
            <div className="slideshow" onClick={() => setLightbox(true)}>
              <AnimatePresence mode="wait">
                <motion.img
                  key={active} src={photos[active]} alt=""
                  initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }} transition={{ duration: 0.9 }}
                />
              </AnimatePresence>
              <div className="slideshow__dots">
                {photos.map((_, i) => (
                  <button key={i} className={i === active ? 'on' : ''}
                    onClick={(e) => { e.stopPropagation(); setActive(i); }} />
                ))}
              </div>
            </div>
          </Reveal>
        ) : (
          <p className="gallery__empty">Photos coming soon ✦</p>
        )}

        {/* Guest photo-share via QR (links to Dearest / Wedibox / etc.) */}
        <Reveal delay={0.15}>
          <div className="share">
            <h3>{t('photos.shareTitle')}</h3>
            <p>{t('photos.shareBody')}</p>
            {(() => {
              const qr = qrUrl
                ? <img className="share__qr-img" src={qrUrl} alt="Scan to share your photos" />
                : <div className="qr-placeholder">QR</div>;
              return (
                <div className="share__qr">
                  {shareUrl
                    ? <a href={shareUrl} target="_blank" rel="noreferrer">{qr}</a>
                    : qr}
                </div>
              );
            })()}
          </div>
        </Reveal>
      </div>

      <AnimatePresence>
        {lightbox && (
          <motion.div className="lightbox" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setLightbox(false)}>
            <button className="lb__nav lb__prev" onClick={(e) => { e.stopPropagation(); go(-1); }}>‹</button>
            <motion.img key={active} src={photos[active]} alt=""
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} />
            <button className="lb__nav lb__next" onClick={(e) => { e.stopPropagation(); go(1); }}>›</button>
            <button className="lb__close" onClick={() => setLightbox(false)}>✕</button>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .gallery { background: var(--ivory); }
        .slideshow {
          position: relative; max-width: 900px; margin: 0 auto; aspect-ratio: 3 / 2;
          overflow: hidden; cursor: zoom-in; border: 1px solid var(--line); background: var(--ivory-deep);
        }
        .slideshow img { width: 100%; height: 100%; object-fit: cover; position: absolute; inset: 0; }
        .slideshow__dots { position: absolute; bottom: 14px; left: 0; right: 0; display: flex; gap: 8px; justify-content: center; z-index: 2; }
        .slideshow__dots button {
          width: 9px; height: 9px; border-radius: 50%; border: none; cursor: pointer;
          background: rgba(255,255,255,0.5); transition: all 0.3s;
        }
        .slideshow__dots button.on { background: var(--cream); width: 22px; border-radius: 999px; }
        .gallery__empty { text-align: center; color: var(--gold); font-style: italic; font-size: 1.2rem; }

        .share { text-align: center; margin-top: 4rem; }
        .share h3 { font-size: 1.6rem; color: var(--bordeaux); margin-bottom: 0.5rem; }
        .share p { color: var(--ink-soft); max-width: 420px; margin: 0 auto 1.6rem; }
        .qr-placeholder {
          width: 150px; height: 150px; margin: 0 auto; border: 1px dashed var(--gold);
          display: flex; align-items: center; justify-content: center;
          font-family: var(--serif-display); letter-spacing: 0.2em; color: var(--gold);
        }
        .share__qr-img { width: 150px; height: 150px; margin: 0 auto; object-fit: contain; border: 1px solid var(--line); background: var(--cream); }

        .lightbox {
          position: fixed; inset: 0; z-index: 200; background: rgba(20,16,14,0.94);
          display: flex; align-items: center; justify-content: center; padding: 4vw;
        }
        .lightbox img { max-width: 90vw; max-height: 86vh; object-fit: contain; }
        .lb__nav, .lb__close {
          position: absolute; background: none; border: none; color: var(--cream);
          cursor: pointer; font-family: var(--serif-display);
        }
        .lb__nav { font-size: 3rem; top: 50%; transform: translateY(-50%); padding: 0 1.4rem; }
        .lb__prev { left: 0; } .lb__next { right: 0; }
        .lb__close { top: 24px; right: 28px; font-size: 1.6rem; }
      `}</style>
    </section>
  );
}
