import { motion } from 'framer-motion';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { college } from '../../data/collegeData';

const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${college.name}, ${college.address.join(', ')}`)}`;

export default function CampusLocation() {
  return <div className="wrap pt-12">
    <motion.a href={MAPS_URL} target="_blank" rel="noopener noreferrer" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} whileHover={{ y: -6, scale: 1.01 }}
      className="group relative flex flex-col items-center gap-5 overflow-hidden rounded-3xl border border-white/20 bg-white/10 p-6 text-center shadow-2xl backdrop-blur-xl sm:flex-row sm:p-8 sm:text-left">
      <span className="blob -left-10 -top-10" aria-hidden="true" />
      <span className="pin-pulse relative shrink-0"><MapPin size={28} aria-hidden="true" /></span>
      <span className="relative flex-1">
        <span className="block text-lg font-bold text-white">Find our campus</span>
        <span className="block text-sm text-blue-100">{college.name}, {college.address.join(', ')}</span>
      </span>
      <span className="relative inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-navy">Open in Google Maps<ArrowUpRight size={18} className="transition group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden="true" /></span>
    </motion.a>
  </div>;
}
