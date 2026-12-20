import {semester,sem1,sem2,training,HU310,HU410,M3,M4} from './common.js';
export default {title:'Diploma in Civil Engineering (C-24)',semesters:{
1:sem1([['CE-105','Basic Surveying'],['CE-106','Building Materials']],['CE-108','Basic Surveying Lab']),
2:sem2(['CE-206','Engineering Mechanics'],['CE-208','Material Testing Lab']),
3:semester([M3,['CE-302','Strength of Materials'],['CE-303','Hydraulics'],['CE-304','Levelling Surveying'],['CE-305','Transportation Engg'],['CE-306','Construction Practice']],[['CE-307','Building Drawing'],['CE-308','Hydraulics Lab'],['CE-309','Levelling Surveying Lab'],HU310]),
4:semester([M4,['CE-402','Reinforced Concrete Structures'],['CE-403','Irrigation Engineering'],['CE-404','Basic Quantity Surveying'],['CE-405','Water Supply and Sanitary Engineering'],['CE-406','Advanced Surveying']],[['CE-407','Civil Engineering Drawing'],['CE-408','Advanced Surveying Lab'],['CE-409','Basic Civil Engineering CAD Lab'],HU410]),
5:semester([['CE-501','Construction Management & Entrepreneurship'],['CE-502','Steel Structures'],['CE-503','Soil Mechanics'],['CE-504','Advanced Quantity Surveying'],['CE-505E A/B','Theory of Structures / Integrated Waste Management',1],['CE-506E A/B','Construction Technology & Valuation / Green Buildings and Energy Conservation',1]],[['CE-507','Structural Engineering Drawing'],['CE-508','Civil Engineering Computer applications Lab'],['CE-509','Construction Technology Lab'],['CE-510','Project Work']]),
6:training('CE-601')}};
