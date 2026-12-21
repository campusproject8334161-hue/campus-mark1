import { useState } from 'react';import { Link, useNavigate } from 'react-router-dom';import { GraduationCap, X } from 'lucide-react';import { useStudent } from '../../context/StudentContext';
// Recent PINs live in localStorage for quick re-entry (newest first, deduplicated, max 5). A PIN only identifies a profile; it is not authentication.
const RECENT_KEY='recentStudentPins',MAX_RECENT=5;
const readRecent=()=>{try{const a=JSON.parse(localStorage.getItem(RECENT_KEY));return Array.isArray(a)?a.filter(x=>typeof x==='string').slice(0,MAX_RECENT):[]}catch{return[]}};
const writeRecent=a=>{try{localStorage.setItem(RECENT_KEY,JSON.stringify(a))}catch{}};
export default function Login(){const[pin,setPin]=useState(''),[err,setErr]=useState(''),[recent,setRecent]=useState(readRecent),nav=useNavigate(),{login}=useStudent();
const go=e=>{e.preventDefault();const r=login(pin);if(!r.ok)return setErr(r.error.message);writeRecent([r.profile.pin,...readRecent().filter(x=>x!==r.profile.pin)].slice(0,MAX_RECENT));nav('/student')};
const drop=p=>{const n=recent.filter(x=>x!==p);writeRecent(n);setRecent(n)};
const clearAll=()=>{writeRecent([]);setRecent([])};
return <div className="grid min-h-screen place-items-center bg-gradient-to-br from-navy to-brand p-4"><form onSubmit={go} className="glass w-full max-w-md rounded-3xl p-8" noValidate>
<span className="grid h-12 w-12 place-items-center rounded-xl bg-navy text-white"><GraduationCap/></span><h1 className="mt-4 text-2xl font-bold text-navy">Student Portal</h1><p className="text-sm text-mute">Enter your PIN and we’ll load your branch, year and syllabus.</p>
<label htmlFor="pin" className="mt-6 block text-sm font-medium">Student PIN</label>
<input id="pin" name="pin" value={pin} onChange={e=>{setPin(e.target.value);setErr('')}} placeholder="e.g. 24005-CS-001" autoComplete="on" aria-invalid={!!err} aria-describedby="e" className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"/>
<p id="e" role="alert" className="mt-1 min-h-5 text-sm text-red-600">{err}</p>
{recent.length>0&&<div className="mb-4 mt-1"><div className="flex items-center justify-between text-xs text-mute"><span id="recent-pins">Recent PINs</span><button type="button" onClick={clearAll} className="hover:text-red-600 hover:underline">Clear</button></div>
<ul aria-labelledby="recent-pins" className="mt-2 flex flex-wrap gap-2">{recent.map(d=><li key={d} className="flex items-center rounded-full border border-slate-300 bg-white text-xs"><button type="button" onClick={()=>{setPin(d);setErr('')}} className="rounded-l-full py-1 pl-2.5 pr-1.5 hover:text-brand">{d}</button><button type="button" onClick={()=>drop(d)} aria-label={`Remove ${d} from recent PINs`} title="Remove" className="rounded-r-full py-1 pl-1 pr-2 text-mute hover:text-red-600"><X size={12}/></button></li>)}</ul></div>}
<button className="btn-primary w-full">Login</button>
<Link to="/" className="mt-4 block text-center text-sm text-brand hover:underline">Back to college website</Link></form></div>}
