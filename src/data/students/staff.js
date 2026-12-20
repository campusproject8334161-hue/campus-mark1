// DEMONSTRATION faculty only. No real staff identities. A person may have many assignments.
export const staff = [
 {id:'DEMO-F1',name:'Demo Faculty 1',designation:'Lecturer (demo)',department:'CSE',photo:null,contact:null,demo:true,assignments:[{branch:'CSE',regulation:'C-24',semester:5,subjectCodes:['CS-502','CS-503']},{branch:'CSE',regulation:'C-24',semester:3,subjectCodes:['CS-303','CS-304']}]},
 {id:'DEMO-F2',name:'Demo Faculty 2',designation:'Lecturer (demo)',department:'CSE',photo:null,contact:null,demo:true,assignments:[{branch:'CSE',regulation:'C-24',semester:5,subjectCodes:['CS-504']},{branch:'CSE',regulation:'C-24',semester:3,subjectCodes:['CS-305']}]},
 {id:'DEMO-F3',name:'Demo Faculty 3',designation:'Lecturer (demo)',department:'ECE',photo:null,contact:null,demo:true,assignments:[{branch:'ECE',regulation:'C-24',semester:5,subjectCodes:['EC-502']}]},
];
export const targetedNotifications = [
 {id:101,cat:'Academic',title:'First-year orientation (C-26 CSE)',date:'2026-12-12',desc:'Demo targeted notice.',pdf:false,target:{branch:'CSE',regulation:'C-26',year:1}},
 {id:102,cat:'Examination',title:'Third-year ECE lab schedule (C-24)',date:'2026-12-11',desc:'Demo targeted notice.',pdf:true,target:{branch:'ECE',regulation:'C-24',year:3}},
 {id:103,cat:'Academic',title:'C-24 CSE project work guidelines',date:'2026-12-09',desc:'Demo targeted notice.',pdf:true,target:{branch:'CSE',regulation:'C-24'}},
 {id:104,cat:'Academic',title:'Semester 5 elective choices (CSE)',date:'2026-12-08',desc:'Demo targeted notice.',pdf:false,target:{branch:'CSE',semester:5}},
];
