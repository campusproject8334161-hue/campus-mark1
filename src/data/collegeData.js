// Official website content lives in officialData.js. Photos, events and research entries here are still placeholders.
import { BRANCHES } from './academic/branches.js';
import { intake, TOTAL_INTAKE, notifications, officialPages } from './officialData.js';
export { notifications };
export const college={name:'Government Polytechnic Nizamabad',loc:'Nizamabad, Telangana',phone:'9912342005',code:'005',address:['Kanteshwar','Nizamabad','Telangana']};
// Public top menu. `nav` is the main bar, `navMore` is the "More" dropdown; each page appears once. Faculty is in the main bar; Achievements sits under More to keep the bar the same width.
export const nav=[['Home','/'],['Departments','/departments'],['Faculty','/faculty'],['Academics','/academics'],['Events','/events'],['Infrastructure','/infrastructure'],['Admissions','/admissions']];
export const navMore=[['Gallery','/gallery'],['Achievements','/achievements'],['About','/about'],['Alumni','/alumni'],['Research','/research'],['Notifications','/notifications'],['Contact','/contact']];
export const quickLinks=[['About','/about'],['Departments','/departments'],['Academics','/academics'],['Faculty','/faculty'],['Events','/events']];
export const ESTABLISHED_YEAR=1959; // Government Polytechnic Nizamabad was established in 1959 (confirmed by the project owner).
export const departments=[
['Computer Engineering','Programming, networks, databases and software development.'],
['Electronics Engineering','Circuits, embedded systems and communication technology.'],
['Electrical Engineering','Power systems, machines and electrical safety.'],
['Mechanical Engineering','Design, manufacturing, thermal and workshop practice.'],
['Civil Engineering','Surveying, structures, materials and construction.'],
[BRANCHES.SCT.name,'Semiconductor devices, electronics fundamentals and chip technology.'],
[BRANCHES.ES.name,'Embedded hardware, microcontrollers and firmware development.']].map(([name,desc])=>({name,desc,intake:{'Computer Engineering':intake.cse,'Electronics Engineering':intake.ece,'Electrical Engineering':intake.eee,'Mechanical Engineering':intake.mech,'Civil Engineering':intake.civil,[BRANCHES.ES.name]:intake.es}[name]}));
// Homepage statistics, from the official website. Years of Excellence is counted from the establishment year.
export const stats=[[String(departments.filter(d=>d.intake).length),'Diploma Programmes'],[String(TOTAL_INTAKE),'Annual Intake'],['19.63','Acre Campus'],[`${new Date().getFullYear()-ESTABLISHED_YEAR}+`,'Years of Excellence']];
const pic=(i)=>`https://picsum.photos/seed/gpn${i}/800/500`;
export {pic};
// Placeholder photos until real college pictures are supplied: replace src / alt here (files in /public can be used as '/name.jpg').
export const gallery=[30,31,32,33,34,35].map((n,i)=>({src:pic(n),alt:`Gallery ${i+1}`}));
export const events=[['Technical Symposium','2026-01-18','Student project showcase and quizzes.'],['Sports Meet','2026-02-05','Inter-department athletics and games.'],['Industry Visit','2026-02-20','Guided visit to a manufacturing unit.']];
// Content for the secondary public pages: [title, cards[[heading,text,links?]]]
export const pages={
...officialPages,
research:['Research & Innovation',[['Student Projects','Placeholder'],['Innovation Cell','Placeholder'],['Publications','Placeholder']]]};
