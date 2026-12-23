import { createContext, useContext, useMemo, useState } from 'react';
import { getStudentAcademicInformation } from '../data/academic/studentClassification';
import { useAttendance, clearAttendanceCache } from '../hooks/useAttendance';import { clearResultsCache } from '../hooks/useResults';
const Ctx=createContext(null);export const useStudent=()=>useContext(Ctx);
const KEY='cms_demo_pin';const load=()=>{try{return sessionStorage.getItem(KEY)}catch{return null}};
// Demo only: this stores the PIN for navigation. It is NOT authentication.
export function StudentProvider({children}){const[pin,setPin]=useState(load);
 // Sync from the official record: the same cached SBTET request the header and profile already use.
 const{data}=useAttendance(pin);const officialSemester=data?.student?.semesterNo??null;
 const r=useMemo(()=>pin?getStudentAcademicInformation(pin,{officialSemester}):null,[pin,officialSemester]);
 const login=raw=>{const x=getStudentAcademicInformation(raw);if(x.ok){try{sessionStorage.setItem(KEY,x.profile.pin)}catch{}setPin(x.profile.pin)}return x};
 const logout=()=>{try{sessionStorage.removeItem(KEY)}catch{}clearAttendanceCache();clearResultsCache();setPin(null)};
 return <Ctx.Provider value={{info:r&&r.ok?r:null,login,logout}}>{children}</Ctx.Provider>}
