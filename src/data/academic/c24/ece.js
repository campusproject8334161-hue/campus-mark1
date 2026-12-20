import {semester,sem1,sem2,training,HU310,HU410,M3,M4,EC501} from './common.js';
export const ec1=[['EC-105','Basic Electronics'],['EC-106','Semiconductor Devices']];
export default {title:'Diploma in Electronics and Communication Engineering (C-24)',semesters:{
1:sem1(ec1,['EC-108','Basic Electronics Lab']),
2:sem2(['EC-206','Electronic Devices & Circuits'],['EC-208','Electronic Devices & Circuits Lab']),
3:semester([M3,['EC-302','Digital Electronics'],['EC-303','Communication Systems'],['EC-304','Network Analysis'],['EC-305','Linear Integrated Circuits & Applications'],['EC-306','Electronic Measuring Instruments']],[['EC-307','Digital Electronics Lab'],['EC-308','Communication systems & Networks Lab'],['309','Linear Integrated Circuits & Applications Lab'],HU310]),
4:semester([M4,['EC-402','Microprocessors & Microcontrollers'],['CS-403','Python Programming'],['EC-404','Data Communications and Computer Networks'],['EC-405','Microwave Communication'],['EC-406','Semiconductor Technology']],[['EC-407','Microcontrollers Lab'],['CS-408','Python Programming Lab'],['EC-409','Computer Hardware & Networking Lab'],HU410]),
5:semester([EC501,['EC-502','Mobile and Optical Fiber Communications'],['EC-503','DCD Using Verilog HDL'],['EC-504','Industrial & Power Electronics'],['CS-505A/EC-505B','Internet of Things / Signals & Systems (Theory Course (elective))',1],['EC-506A/CS-506B','Embedded Systems with Arduino / Machine Learning (Theory Course (elective))',1]],[['EC-507','DCD using Verilog HDL Lab'],['EC-508','Industrial & Power Electronics Lab'],['EC-509','IoT & Arduino Programming Lab'],['EC-510','Project Work']]),
6:training('601')}};
