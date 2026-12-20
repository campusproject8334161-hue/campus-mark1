// Row builder for the C-24 "6 theory + 4 practical" template. Type comes from row position in the template.
// credits: only filled where the source table shows a credit column (2.5 theory / 1.25 practical).
export const semester = (theory, practical, withCredits=false) => [
  ...theory.map(([code,name,elective]) => ({code,name,type:'Theory',elective:!!elective,credits:withCredits?2.5:null})),
  ...practical.map(([code,name]) => ({code,name,type:/project work/i.test(name)?'Project':'Practical',credits:withCredits?1.25:null})),
];
export const training = code => [{code,name:'Industrial Training (20 credits)',type:'Training',credits:20}];
const H=['HU-101','Basic English'],M=['SC-102','Basic Engineering Mathematics'],P=['SC-103','Basic Physics'],C=['SC-104','General Engineering Chemistry'];
export const sem1 = (t2,lab108,cr=true) => semester([H,M,P,C,...t2],[['ME-107','Engineering Drawing-I'],lab108,['SC-109','Basic Science Lab'],['CS-110','Computer Fundamentals Lab']],cr);
export const sem2 = (t206,lab208) => semester([['HU-201','Advanced English'],['SC-202','Engineering Mathematics'],['SC-203','Applied Physics'],['SC-204','Applied Engineering Chemistry'],['CS-205','Programming In C'],t206],[['ME-207','Engineering Drawing-II'],lab208,['SC-209','Applied Science Lab'],['CS-210','Programming In C Lab']]);
export const HU310=['HU-310','Communication skills & Life Skills Lab'], HU410=['HU-410','Employability Skills Lab'];
export const M3=['SC-301','Applied Engineering Mathematics'], M4=['SC-401','Advanced Engineering Mathematics'], EC501=['EC-501','Entrepreneurship & Startups'];
