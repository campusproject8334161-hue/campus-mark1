// ILLUSTRATIVE PLACEHOLDER DATA — not verified official college information.
import { BRANCHES } from './academic/branches.js';
export const college={name:'Government Polytechnic Nizamabad',loc:'Nizamabad, Telangana',phone:'+91 00000 00000',email:'office@example.edu'};
// Public top menu. `nav` is the main bar, `navMore` is the "More" dropdown; each page appears once. Faculty (/faculty) is deliberately in neither: its route still
// works and it stays linked from the footer quick links below.
export const nav=[['Home','/'],['Departments','/departments'],['Academics','/academics'],['Events','/events'],['Infrastructure','/infrastructure'],['Admissions','/admissions'],['Achievements','/achievements']];
export const navMore=[['About','/about'],['Alumni','/alumni'],['Research','/research'],['Contact','/contact']];
export const quickLinks=[['About','/about'],['Departments','/departments'],['Academics','/academics'],['Faculty','/faculty'],['Events','/events']];
export const ESTABLISHED_YEAR=1959; // Government Polytechnic Nizamabad was established in 1959 (confirmed by the project owner).
export const departments=[
['Computer Engineering','Programming, networks, databases and software development.'],
['Electronics Engineering','Circuits, embedded systems and communication technology.'],
['Electrical Engineering','Power systems, machines and electrical safety.'],
['Mechanical Engineering','Design, manufacturing, thermal and workshop practice.'],
['Civil Engineering','Surveying, structures, materials and construction.'],
[BRANCHES.SCT.name,'Semiconductor devices, electronics fundamentals and chip technology.'],
[BRANCHES.ES.name,'Embedded hardware, microcontrollers and firmware development.']].map(([name,desc])=>({name,desc}));
// Homepage statistics. Departments is counted from the list above and Years of Excellence from the establishment year, so neither needs editing again.
export const stats=[['1200+','Students'],['50+','Faculty Members'],[String(departments.length),'Departments'],[`${new Date().getFullYear()-ESTABLISHED_YEAR}+`,'Years of Excellence']];
const pic=(i)=>`https://picsum.photos/seed/gpn${i}/800/500`;
export {pic};
export const notifications=[
{id:1,cat:'Examination',title:'Semester examination time table released',date:'2026-12-10',desc:'Placeholder: schedule for the upcoming semester examinations.',pdf:true},
{id:2,cat:'Academic',title:'Revised academic calendar',date:'2026-12-05',desc:'Placeholder: updated working days and holidays.',pdf:true},
{id:3,cat:'General',title:'Annual day celebrations',date:'2026-11-28',desc:'Placeholder: cultural programme details.',pdf:false},
{id:4,cat:'Admissions',title:'Admission counselling schedule',date:'2026-11-20',desc:'Placeholder: certificate verification dates.',pdf:true},
{id:5,cat:'Examination',title:'Fee payment last date',date:'2026-11-15',desc:'Placeholder: examination fee notice.',pdf:true}];
export const events=[['Technical Symposium','2026-01-18','Student project showcase and quizzes.'],['Sports Meet','2026-02-05','Inter-department athletics and games.'],['Industry Visit','2026-02-20','Guided visit to a manufacturing unit.']];
// Content for the secondary public pages: [intro, cards[[title,text]]]
export const pages={
about:['About the college',[['Vision','Placeholder vision statement.'],['Mission','Placeholder mission statement.'],['History','Placeholder history of the institution.']]],
academics:['Academics',[['Diploma Programmes','Placeholder: three-year diploma courses.'],['Syllabus & Scheme','Placeholder: curriculum overview.'],['Examinations','Placeholder: semester pattern and assessment.']]],
faculty:['Faculty',[['Faculty Name 1','Lecturer, Computer Engineering'],['Faculty Name 2','Lecturer, Electronics'],['Faculty Name 3','Senior Lecturer, Mechanical'],['Faculty Name 4','Lecturer, Civil']]],
infrastructure:['Infrastructure',[['Laboratories','Placeholder'],['Library','Placeholder'],['Computer Labs','Placeholder'],['Classrooms','Placeholder'],['Workshops','Placeholder'],['Campus Facilities','Placeholder']]],
admissions:['Admissions',[['Eligibility','Placeholder eligibility criteria.'],['Process','Placeholder admission steps.'],['Fees','Placeholder fee structure.']]],
achievements:['Achievements',[['Student Achievements','Placeholder'],['Academic Achievements','Placeholder'],['Technical Competitions','Placeholder'],['Awards & Recognition','Placeholder']]],
alumni:['Alumni',[['Alumni Network','Placeholder: stay connected.'],['Success Stories','Placeholder'],['Alumni Meet','Placeholder']]],
research:['Research & Innovation',[['Student Projects','Placeholder'],['Innovation Cell','Placeholder'],['Publications','Placeholder']]],
contact:['Contact Us',[['Phone',college.phone],['Email',college.email],['Address',college.loc]]]};
