import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Img } from './Page';

const btn = 'absolute grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white';

// Thumbnails that open in a full-screen viewer. Esc closes, arrow keys move, focus returns to the thumbnail.
export default function Gallery({ photos, className = '', itemClass = () => '' }) {
  const [index, setIndex] = useState(null);
  const open = index !== null;
  const move = step => setIndex(i => (i + step + photos.length) % photos.length);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement, overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = e => {
      if (e.key === 'Escape') setIndex(null);
      if (e.key === 'ArrowRight') move(1);
      if (e.key === 'ArrowLeft') move(-1);
      if (e.key === 'Tab') { // keep focus inside the viewer
        const items = [...document.querySelectorAll('[data-viewer] button')], at = items.indexOf(document.activeElement);
        e.preventDefault();
        items[(at + (e.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
      }
    };
    addEventListener('keydown', onKey);
    return () => { removeEventListener('keydown', onKey); document.body.style.overflow = overflow; opener?.focus(); };
  }, [open]);

  return <MotionConfig reducedMotion="user">
    <div className={className}>{photos.map((p, i) => <button key={p.src} type="button" onClick={() => setIndex(i)} aria-label={`Open ${p.alt} full screen`} className={`group overflow-hidden rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand ${itemClass(i)}`}>
      <Img src={p.src} alt={p.alt} className="h-full w-full transition duration-500 group-hover:scale-105" /></button>)}</div>
    {createPortal(<AnimatePresence>{open && <motion.div data-viewer role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} onClick={() => setIndex(null)}>
      <motion.img key={photos[index].src} src={photos[index].src} alt={photos[index].alt} onClick={e => e.stopPropagation()} className="h-full w-full object-contain" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: 0.3 }} />
      <button type="button" autoFocus aria-label="Close" onClick={() => setIndex(null)} className={`${btn} right-4 top-4`}><X /></button>
      <button type="button" aria-label="Previous photo" onClick={e => { e.stopPropagation(); move(-1); }} className={`${btn} left-3 top-1/2 -translate-y-1/2`}><ChevronLeft /></button>
      <button type="button" aria-label="Next photo" onClick={e => { e.stopPropagation(); move(1); }} className={`${btn} right-3 top-1/2 -translate-y-1/2`}><ChevronRight /></button>
    </motion.div>}</AnimatePresence>, document.body)}
  </MotionConfig>;
}
