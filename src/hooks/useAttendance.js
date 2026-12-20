import { useCallback, useEffect, useState } from 'react';
import { fetchAttendance } from '../services/attendanceApi';
import { getStudentName } from '../data/academic/attendance';

// In-memory cache + in-flight de-duplication so the header, dashboard and profile share ONE request per PIN.
// Cleared on logout. State is tagged with the PIN it belongs to, so a record is never shown for a different PIN.
const TTL = 5 * 60 * 1000;
const cache = new Map(), inflight = new Map();
let generation = 0;
export const clearAttendanceCache = () => { generation++; cache.clear(); inflight.clear(); };
const fresh = pin => { const h = cache.get(pin); return h && Date.now() - h.at < TTL ? h : null; };
function load(pin) {
  if (!inflight.has(pin)) {
    const gen = generation;
    const p = fetchAttendance(pin).then(d => { if (gen === generation) cache.set(pin, { data: d, at: Date.now() }); return d; }).finally(() => { if (gen === generation) inflight.delete(pin); });
    inflight.set(pin, p);
  }
  return inflight.get(pin);
}

export function useAttendance(pin) {
  const [tick, setTick] = useState(0);
  const [st, setSt] = useState(() => { const h = pin && fresh(pin); return h ? { pin, status: 'ready', data: h.data, error: null } : { pin, status: 'loading', data: null, error: null }; });

  useEffect(() => {
    if (!pin) return undefined;
    const hit = tick === 0 ? fresh(pin) : null;
    if (hit) { setSt({ pin, status: 'ready', data: hit.data, error: null }); return undefined; }
    let live = true;
    setSt({ pin, status: 'loading', data: null, error: null });
    load(pin).then(data => { if (live) setSt({ pin, status: 'ready', data, error: null }); })
      .catch(error => { if (live) setSt({ pin, status: 'error', data: null, error }); });
    return () => { live = false; };
  }, [pin, tick]);

  const reload = useCallback(() => { inflight.delete(pin); cache.delete(pin); setTick(t => t + 1); }, [pin]);
  const cur = st.pin === pin ? st : { status: 'loading', data: null, error: null }; // never show another PIN's record
  return { status: cur.status, data: cur.data, error: cur.error, reload };
}

// The logged-in student's real name from SBTET. status: loading | ready | error. name is null unless SBTET supplied one.
export function useStudentName(pin) {
  const { status, data, error, reload } = useAttendance(pin);
  return { status, name: status === 'ready' ? getStudentName(data) : null, student: status === 'ready' ? data.student : null, error, reload };
}
