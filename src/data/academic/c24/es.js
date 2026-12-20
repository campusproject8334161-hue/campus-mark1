import {semester,sem1,sem2,training,HU310,HU410,M3,M4,EC501} from './common.js';
import {ec1} from './ece.js';
export default {title:'Diploma in Embedded Systems Engineering (C-24)',semesters:{
1:sem1(ec1,['EC-108','Basic Electronics Lab']),
2:sem2(['EC-206','Electronic Devices and Circuits'],['EC-208','Electronic Devices and Circuits Lab']),
3:semester([M3,['EC-302','Digital Electronics'],['ES-303','Advanced Communication Systems'],['EC-304','Network Analysis'],['EC-305','Linear Integrated Circuits & Applications'],['EC-306','Electronic Measuring Instruments']],[['EC-307','Digital Electronics Lab'],['ES-308','Advanced Communication Systems Lab'],['EC-309','Linear Integrated Circuits & Applications Lab'],HU310]),
4:semester([M4,['EC-402','Microprocessors & Microcontrollers'],['ES-403','Basic Embedded Systems'],['EC-404','Data Communication and Computer Networks'],['ES-405','Linux and Python Programming'],['ES-406','Embedded Real Time Operating Systems']],[['EC-407','Microcontrollers Lab'],['ES-408','Linux and Python Programming Lab'],['EC-409','Computer Hardware and Networking Lab'],HU410]),
5:semester([EC501,['ES-502','Embedded Microcontrollers'],['ES-503','Embedded C'],['ES-504','Embedded Systems Design & Applications'],['ES-505EA (EC-503) / CSE-505EB','Digital Circuit Design using Verilog HDL / Cloud Computing & Big Data',1],['CS-506 EA / ES-506EB','Artificial Intelligence / Basics of VLSI Circuits',1]],[['EC-507','Digital Circuit Design using Verilog HDL Lab'],['ES-508','Embedded Microcontrollers Programming Lab'],['ES-509','Embedded C Lab'],['ES-510','Project Work']]),
6:training('601')}};
