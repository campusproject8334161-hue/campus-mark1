import { useEffect, useState } from 'react';import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';import { AnimatePresence, motion } from 'framer-motion';
import { GraduationCap, Menu, X, Phone, Mail, MapPin, ChevronDown } from 'lucide-react';import { nav, college } from '../data/collegeData';import Toast from '../components/common/Toast';
const cls=({isActive})=>`rounded-lg px-3 py-2 text-sm font-medium transition ${isActive?'bg-navy text-white':'text-ink hover:bg-white'}`;
// Dropdown items sit on a solid white card, so they use dark text and a grey hover (the shared `cls` hovers to white, which is invisible there).
const dd=({isActive})=>`block whitespace-nowrap rounded-md px-4 py-2.5 text-sm font-medium transition ${isActive?'bg-navy text-white':'text-slate-700 hover:bg-slate-100 hover:text-slate-900'}`;
export default function PublicLayout(){const[open,setOpen]=useState(false),[more,setMore]=useState(false),[sc,setSc]=useState(false),loc=useLocation();
useEffect(()=>{const f=()=>setSc(scrollY>20);f();addEventListener('scroll',f,{passive:true});return()=>removeEventListener('scroll',f)},[]);
useEffect(()=>{setOpen(false);setMore(false);scrollTo(0,0)},[loc.pathname]);
return <div className="min-h-screen">
<div className="bg-navy text-xs text-white"><div className="wrap flex flex-wrap items-center justify-between gap-2 py-2"><div className="flex flex-wrap gap-x-4 gap-y-1"><span className="flex items-center gap-1"><Phone size={14}/>{college.phone}</span><span className="hidden items-center gap-1 sm:flex"><Mail size={14}/>{college.email}</span><span className="hidden items-center gap-1 md:flex"><MapPin size={14}/>{college.loc}</span></div></div></div>
<header className={`sticky top-0 z-50 transition ${sc?'glass':'bg-white'}`}><div className="wrap flex items-center justify-between py-3">
<Link to="/" className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-navy text-white"><GraduationCap size={22}/></span><span className="leading-tight"><span className="block text-sm font-bold text-navy sm:text-base">{college.name}</span><span className="block text-xs text-mute">{college.loc}</span></span></Link>
<nav aria-label="Main" className="hidden items-center gap-1 xl:flex">{nav.slice(0,7).map(([l,p])=><NavLink key={p} to={p} end={p==='/'} className={cls}>{l}</NavLink>)}
<div className="relative"><button onClick={()=>setMore(!more)} aria-expanded={more} className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium hover:bg-white">More<ChevronDown size={16}/></button>
<AnimatePresence>{more&&<motion.div initial={{opacity:0,y:-6}} animate={{opacity:1,y:0}} exit={{opacity:0}} className="absolute right-0 top-full z-50 mt-2 flex min-w-[200px] flex-col rounded-lg border border-slate-200 bg-white p-1 shadow-lg">{nav.slice(7).map(([l,p])=><NavLink key={p} to={p} className={dd}>{l}</NavLink>)}</motion.div>}</AnimatePresence></div>
<Link to="/student/login" className="btn-primary ml-2">Student Portal</Link></nav>
<button className="xl:hidden p-2" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div>
<AnimatePresence>{open&&<motion.nav initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} className="overflow-hidden bg-white xl:hidden" aria-label="Mobile"><div className="wrap grid gap-1 py-3 sm:grid-cols-2">{nav.map(([l,p])=><NavLink key={p} to={p} end={p==='/'} className={cls}>{l}</NavLink>)}<Link to="/student/login" className="btn-primary mt-2 sm:col-span-2">Student Portal</Link></div></motion.nav>}</AnimatePresence></header>
<main><motion.div key={loc.pathname} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{duration:.3}}><Outlet/></motion.div></main>
<footer className="mt-20 bg-navy text-blue-100"><div className="wrap grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4 text-sm">
<div><h3 className="mb-3 font-semibold text-white">{college.name}</h3><p>Technical education, innovation and excellence. (Placeholder text.)</p></div>
<div><h3 className="mb-3 font-semibold text-white">Quick links</h3><ul className="space-y-1">{nav.slice(1,6).map(([l,p])=><li key={p}><Link className="hover:underline" to={p}>{l}</Link></li>)}</ul></div>
<div><h3 className="mb-3 font-semibold text-white">Student corner</h3><ul className="space-y-1"><li><Link className="hover:underline" to="/student/login">Student login</Link></li><li><Link className="hover:underline" to="/admissions">Admissions</Link></li><li><Link className="hover:underline" to="/events">Events</Link></li></ul></div>
<div><h3 className="mb-3 font-semibold text-white">Contact</h3><p>{college.loc}</p><p>{college.phone}</p><p>{college.email}</p></div></div>
<div className="border-t border-white/10 py-4 text-center text-xs">© 2026 {college.name}. Demo frontend with placeholder content.</div></footer><Toast/></div>}
