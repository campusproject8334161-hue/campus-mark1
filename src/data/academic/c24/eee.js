import {semester,sem1,sem2,training,HU310,HU410,M3,M4,EC501} from './common.js';
export default {title:'Diploma in Electrical and Electronics Engineering (C-24)',semesters:{
1:sem1([['EE-105','Electrical and Electronics Engineering Materials'],['EE-106','Basic Electrical and Electronics Engineering']],['EE-108','Electrical Workshop Practice']),
2:sem2(['EE-206','Electronic Devices'],['EE-208','Electronics Devices Lab']),
3:semester([M3,['EC-302','Digital Electronics'],['EE-303','DC Machines and Batteries'],['EE-304','Electrical Circuits'],['EE-305','Electrical Power Systems - Generation'],['EE-306','Electrical and Electronic Measuring Instruments']],[['EC-307','Digital Electronics Lab'],['EE-308','DC Machines Lab'],['EE-309','Circuits & Measurements Lab'],HU310]),
4:semester([M4,['EC-402','Microprocessors & Microcontrollers'],['EE-403','AC Machines'],['EE-404','Electrical Estimation & Installation'],['EE-405','Electrical Power Systems - T & D'],['ME-416','Basic Mechanical Engineering']],[['EE-407','Electrical Wiring and Installation Lab'],['EE-408','AC Machines Lab'],['EE-409','CAD Lab'],HU410]),
5:semester([EC501,['EE-502','Power Electronics'],['EE-503','AC Motors'],['EE-504','Electrical Utilization and Traction'],['EE-505 A/B','Industrial Motor Controls / Electric Vehicles',1],['EE-506 A/B','Switchgear and Protection / Advanced Protection of Power Systems',1]],[['EE-507','Power Electronics LAB & P.S LAB'],['EE-508','A.C Motors LAB'],['EE-509','Programmable Logic Controllers Lab & Matlab'],['EE-510','Project Work']]),
6:training('EE-601')}};
