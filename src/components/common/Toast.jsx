import { useEffect, useState } from 'react';import { AnimatePresence, motion } from 'framer-motion';
export default function Toast(){const[m,setM]=useState(null);
useEffect(()=>{let t;const h=e=>{setM(e.detail);clearTimeout(t);t=setTimeout(()=>setM(null),2600)};window.addEventListener('toast',h);return()=>window.removeEventListener('toast',h)},[]);
return <div role="status" aria-live="polite" className="fixed bottom-5 left-1/2 z-[100] -translate-x-1/2 px-4"><AnimatePresence>{m&&<motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} exit={{opacity:0}} className="glass rounded-xl px-4 py-3 text-sm font-medium text-navy">{m}</motion.div>}</AnimatePresence></div>}
