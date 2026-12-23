import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { ArrowUp } from 'lucide-react';

// Site-wide extras: scroll progress bar, back-to-top button and the card cursor spotlight.
export default function Effects() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28 });
  const [top, setTop] = useState(false);

  useEffect(() => {
    const scroll = () => setTop(window.scrollY > 500);
    const move = e => {
      const card = e.target.closest?.('.card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    window.addEventListener('scroll', scroll, { passive: true });
    document.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('scroll', scroll); document.removeEventListener('pointermove', move); };
  }, []);

  return <>
    <motion.div className="scroll-progress" style={{ scaleX }} aria-hidden="true" />
    <AnimatePresence>{top && <motion.button type="button" aria-label="Back to top" className="to-top glass" initial={{ opacity: 0, scale: .6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .6 }} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><ArrowUp size={20} /></motion.button>}</AnimatePresence>
  </>;
}
