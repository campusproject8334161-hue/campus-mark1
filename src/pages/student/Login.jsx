import { useState } from 'react';import { Link, useNavigate } from 'react-router-dom';import { GraduationCap } from 'lucide-react';import { useStudent } from '../../context/StudentContext';
const DEMOS=['24005-CS-001','25005-CS-001','26005-CS-001'];
export default function Login(){const[pin,setPin]=useState(''),[err,setErr]=useState(''),nav=useNavigate(),{login}=useStudent();
const go=e=>{e.preventDefault();const r=login(pin);if(!r.ok)return setErr(r.error.message);nav('/student')};
return <div className="grid min-h-screen place-items-center bg-gradient-to-br from-navy to-brand p-4"><form onSubmit={go} className="glass w-full max-w-md rounded-3xl p-8" noValidate>
<span className="grid h-12 w-12 place-items-center rounded-xl bg-navy text-white"><GraduationCap/></span><h1 className="mt-4 text-2xl font-bold text-navy">Student Portal</h1><p className="text-sm text-mute">Enter your PIN and we’ll load your branch, year and syllabus.</p>
<label htmlFor="pin" className="mt-6 block text-sm font-medium">Student PIN</label>
<input id="pin" value={pin} onChange={e=>{setPin(e.target.value);setErr('')}} placeholder="e.g. 24005-CS-001" autoComplete="off" aria-invalid={!!err} aria-describedby="e" className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"/>
<p id="e" role="alert" className="mt-1 min-h-5 text-sm text-red-600">{err}</p><button className="btn-primary w-full">Login</button>
<div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-mute">Demo PINs:{DEMOS.map(d=><button type="button" key={d} onClick={()=>{setPin(d);setErr('')}} className="rounded-full border border-slate-300 bg-white px-2.5 py-1 hover:border-brand">{d}</button>)}</div>
<Link to="/" className="mt-4 block text-center text-sm text-brand hover:underline">Back to college website</Link><p className="mt-3 text-center text-xs text-mute">Demo only: the PIN identifies a profile, it does not verify who you are.</p></form></div>}
