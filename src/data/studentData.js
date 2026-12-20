// PLACEHOLDER student data — no real student information.
export const student={name:'Student Name',pin:'00000-CM-000',dept:'Computer Engineering',year:'2nd Year',sem:4,phone:'+91 00000 00000',email:'student@example.edu'};
export const attendance=[['Data Structures',88],['Database Systems',92],['Computer Networks',74],['Operating Systems',81],['Web Technologies',90],['Mathematics',68]];
export const days=['Mon','Tue','Wed','Thu','Fri','Sat'];
export const timetable=days.map((d,i)=>[d,...['DS','DBMS','CN','OS','WT','Math'].map((_, j, a)=>a[(i+j)%6]+' · Room '+(101+j))]);
export const slots=['9:30','10:30','11:30','1:30','2:30','3:30'];
export const results={3:[['Data Structures',68,'A'],['Maths',55,'B'],['Digital Electronics',72,'A']],2:[['C Programming',75,'A'],['Physics',60,'B'],['English',64,'B']]};
export const subjects=['DS · CM-401','DBMS · CM-402','CN · CM-403','OS · CM-404','WT · CM-405','Maths · CM-406'];
export const services=[['Fee Payment','CreditCard','Pay college and exam fees.'],['Certificates','Award','Request bonafide and study certificates.'],['Study Materials','BookOpen','Notes and reference material.'],['Previous Papers','FileText','Past question papers.'],['Examination Services','ClipboardCheck','Recounting and exam forms.']];
