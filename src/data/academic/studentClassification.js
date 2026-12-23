// Pure functions. Identification (PIN structure) != classification (academic profile) != authentication (not implemented).
import {BRANCHES,COLLEGE_CODE} from './branches.js';import {REGULATIONS} from './regulations.js';import {academicStartYear,isOddTerm} from './academicCalendar.js';
import {parsePinStructure} from './pin.js';import {CURRICULA} from './curricula.js';import {demoStudents} from '../students/demoStudents.js';import {staff,targetedNotifications} from '../students/staff.js';import {notifications} from '../collegeData.js';
const err=(code,message)=>({ok:false,error:{code,message}});
export const YEAR_LABELS=['First Year','Second Year','Third Year'];
export const parseStudentPIN=parsePinStructure; // structure rules live in pin.js (shared with the backend)
export const identifyStudentBranch=code=>Object.keys(BRANCHES).find(k=>BRANCHES[k].pinCodes.includes(code))||null;
export function identifyStudentRegulation(year){
  const r=Object.entries(REGULATIONS).filter(([,v])=>v.fromYear<=year).sort((a,b)=>b[1].fromYear-a[1].fromYear)[0];return r?r[0]:null;}
export function getStudentAcademicYear(year,date=new Date(),status='regular'){
  if(status!=='regular')return {n:null,notice:'Academic year needs verification by the college office.'};
  const n=academicStartYear(date)-year+1;
  if(n<1)return {n:null,notice:'This batch has not started yet.'};
  if(n>3)return {n:null,notice:'Academic year needs verification by the college office.'};
  return {n};}
export const getStudentSemester=(n,date=new Date())=>n?(n-1)*2+(isOddTerm(date)?1:2):null;
export const getStudentCurriculum=(reg,branch)=>CURRICULA[reg]?.[branch]||null;
export const getStudentSubjects=p=>getStudentCurriculum(p.regulation,p.branchKey)?.semesters[p.semester]||[];
export function getStudentAcademicInformation(raw,{date=new Date(),officialSemester=null}={}){
  const q=parseStudentPIN(raw);if(!q.ok)return q;
  if(q.collegeCode!==COLLEGE_CODE)return err('COLLEGE',`College code ${q.collegeCode} is not recognised.`);
  const branchKey=identifyStudentBranch(q.branchCode);
  if(!branchKey)return err('BRANCH',`Branch code ${q.branchCode} is not recognised.`);
  const regulation=identifyStudentRegulation(q.admissionYear);
  if(!regulation)return err('REGULATION',`No curriculum regulation is configured for the ${q.admissionYear} batch.`);
  if(!BRANCHES[branchKey].regulations.includes(regulation))return err('UNSUPPORTED',`${BRANCHES[branchKey].name} is not offered under ${regulation}.`);
  const rec=demoStudents[q.pin]||{},calendar=getStudentAcademicYear(q.admissionYear,date,rec.status||'regular');
  // The official (SBTET) semester wins over the calendar estimate whenever it is a valid 1-6 value.
  const synced=Number.isInteger(officialSemester)&&officialSemester>=1&&officialSemester<=6;
  const n=synced?Math.ceil(officialSemester/2):calendar.n,notice=synced?null:calendar.notice;
  const semester=synced?officialSemester:getStudentSemester(n,date);
  const profile={pin:q.pin,roll:q.roll,batch:q.admissionYear,collegeCode:q.collegeCode,branchKey,branchName:BRANCHES[branchKey].name,regulation,academicYear:n,yearLabel:n?YEAR_LABELS[n-1]:'Pending verification',semester,classified:!!n,notice:notice||null};
  const curriculum=getStudentCurriculum(regulation,branchKey);
  return {ok:true,profile,curriculum,subjects:getStudentSubjects(profile),curriculumAvailable:!!curriculum};}
const match=(t,p)=>(!t.branch||t.branch===p.branchKey)&&(!t.regulation||t.regulation===p.regulation)&&(!t.year||t.year===p.academicYear)&&(!t.semester||t.semester===p.semester);
export const notificationsFor=p=>[...notifications,...targetedNotifications.filter(n=>p.classified&&match(n.target,p))];
export const staffFor=p=>!p.classified?[]:staff.filter(f=>f.assignments.some(a=>match(a,p)));
