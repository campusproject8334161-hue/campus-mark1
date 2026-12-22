// Content from the official college website home page (https://gptnzbd.dte.telangana.gov.in/),
// pasted by the project owner on 2026-12-22. Long passages are summarised; links are as given there.
const site = 'https://gptnzbd.dte.telangana.gov.in';
const notice = file => `${site}/filePreview?fileName=CMS/${file}`;
const dte = id => `https://dte.telangana.gov.in:443/filePreview?fileName=CMS/File_${id}.pdf`;
const sbtet = route => `https://www.sbtet.telangana.gov.in/index.html#!/index/${route}`;

export const links = {
  officialSite: site,
  officialGallery: `${site}/getGallery`,
  youtube: 'https://youtube.com/@gptnzb?si=ZuvHSEZCupDsr-5j',
  grievanceForm: 'https://forms.gle/M1T6XsA3xmKx7qFc9',
  grievanceEmail: 'gptnzb005.grievance@gmail.com',
};

export const intake = { civil: 60, cse: 60, ece: 120, es: 60, eee: 120, mech: 120 };
export const TOTAL_INTAKE = Object.values(intake).reduce((a, b) => a + b, 0);

export const about = {
  intro: 'Established in 1959 in the heart of Nizamabad city, the institute is affiliated to SBTET Telangana and AICTE, New Delhi, and is certified to ISO 9001:2015. It offers three-year diploma programmes over six semesters on a 19.63 acre campus.',
  vision: 'To emerge as a Leading Technical Institution in providing quality education with practical exposure, employability skills, ethical values, environmental awareness (to the students) and with a zeal for lifelong learning to play an active role in the nation building process.',
  mission: [
    'M1: To achieve academic excellence through effective teaching- learning process and industrial training and to prepare competent employable diploma engineers in their domain.',
    'M2: To impart life skills, ethical values, environmental consciousness and lifelong learning spirit to meet future challenges and to actively serve the society.',
  ],
  principal: 'Smt P. Bharathi is an able administrator and educationalist who has served as Lecturer, Senior Lecturer and Head of Department in Government Polytechnic colleges. She maintains a positive approach with parents, students, staff and stakeholders, and inspires them to excel.',
};

export const notifications = [
  ['Examination', 'April 2026 end semester exams', 'Not_1774375006800_img.pdf'],
  ['Academic', 'Academic calendar 2025-26', 'Not_1761733380395_img.pdf'],
  ['Academic', 'Orientation programme for newly admitted first-year students, 2025-26', 'Not_1774600534406_img.pdf'],
  ['Academic', 'PIN and biometric attendance ID generation, first year 2025-26', 'Not_1774600641178_img.pdf'],
  ['Academic', 'Commencement of classwork for first year', 'Not_1774600415633_img.pdf'],
  ['Admissions', 'Information on admissions', 'Not_1761763180417_img.docx'],
  ['General', 'College fee payment account details', 'Not_1774593289010_img.pdf'],
  ['General', 'Importance of diploma', 'Not_1773308289507_img.pdf'],
  ['General', 'Group insurance policy', 'Not_1761764169572_img.pdf'],
  ['General', 'Fire safety', 'Not_1761763948760_img.pdf'],
  ['General', 'Food safety certificate (FSSAI)', 'Not_1774376153331_img.pdf'],
  ['General', 'NBA certification for CSE branch', 'Not_1761730344669_img.pdf'],
  ['General', 'Mandatory disclosure', 'Not_1774442522552_img.pdf'],
  ['General', 'AICTE permanent ID 1-468191151: mandatory disclosure', 'Not_1774441670972_img.pdf'],
  ['General', 'Srujana Tech Fest 2020 winners', '6061.jpg'],
  ['AICTE', 'EOA 2025-26', 'Not_1774547907036_img.PDF'],
  ['AICTE', 'EOA 2024-25', 'Not_1774547946654_img.pdf'],
  ['AICTE', 'EOA 2022-23', 'Not_1774547797925_img.pdf'],
  ['AICTE', 'EOA 2021-22', 'Not_1774547647036_img.pdf'],
  ['AICTE', 'EOA 2019-20', 'Not_1774547844554_img.pdf'],
  ['AICTE', 'AICTE approval letters 2013 to 2018', '4172.pdf'],
  ['AICTE', 'AICTE approval letters 2003 to 2012', '4149.pdf'],
].map(([cat, title, file], i) => ({ id: i + 1, cat, title, url: notice(file) }));

// Public pages: [title, cards], card = [heading, text, links?], link = [label, url]
const list = ['View list'];
const committee = (name, text, url) => [name, text, url ? [[list[0], url]] : []];

export const officialPages = {
  about: ['About the college', [
    ['Overview', about.intro],
    ['Vision', about.vision],
    ['Mission', about.mission.join(' ')],
    ['Principal', about.principal],
    ['College videos', 'Experience the institute through video.', [['Video 1', 'https://youtu.be/sSnIZWfLPJI?si=QCQKp-npqVYINnio'], ['Video 2', 'https://youtu.be/Tx8afVZGOos?si=vh_iDhT9bOTh2Qkn'], ['YouTube channel', links.youtube]]],
    ['Mandatory disclosures', 'Statutory disclosure document.', [['Open', 'https://drive.google.com/file/d/1_GRds8nJRVOsX2eSH-9U40nLDqe6XYUt/view?usp=drive_link']]],
    committee('Anti-Ragging Committee', 'Constituted under AICTE regulations to prevent and prohibit ragging.', dte('120320260137198172929810')),
    committee('Grievance Redressal Committee', 'Resolves grievances of students and staff.', dte('120320260142355484845493')),
    committee('Women Cell', 'Women’s grievance redressal and welfare (anti sexual harassment).', dte('120320260144194687173722')),
    committee('Disciplinary Committee', 'Maintains discipline and decorum on campus.'),
    committee('SC/ST Committee', 'Prevention of atrocities against SC and ST members.', dte('120320260143361148400876')),
    committee('Institution-Industry Cell', 'Bridges the gap between industries and the institution.', dte('120320260144562022506824')),
    committee('Placement Cell', 'Supports student placements with industry.'),
    committee('Student Councillors', 'Represent students, assist first years and support sports and cultural activities.', dte('120320260147087769789328')),
    committee('Internal Quality Assurance Cell', 'Works to improve academic and administrative quality.', dte('120320260146391590760150')),
    committee('Anti-Drug Abuse Committee', 'Prevents drug abuse on campus under the NDPS Act, 1985.', dte('120320260200259153165317')),
    committee('Ombudsman', 'Sri A. Pullaiah, Regional Joint Director, Office of the Commissioner of Technical Education, Vidhya Bhavan, Nampally, Hyderabad.', 'https://drive.google.com/file/d/1t5XJr70dDUV7dvqhAzVstaKG0lrgmtI3/view?usp=drive_link'),
  ]],
  academics: ['Academics', [
    ['Diploma programmes', `Civil ${intake.civil}, Computer Science ${intake.cse}, Electronics and Communication ${intake.ece}, Embedded Systems ${intake.es}, Electrical and Electronics ${intake.eee}, Mechanical ${intake.mech} seats.`],
    ['Course structure', 'Three years in six semesters: five semesters of classroom and practical work, and the sixth of industrial training.'],
    ['Syllabus and e-content', 'Published by SBTET.', [['View syllabus', sbtet('ViewSyllabus')]]],
    ['SBTET student services', 'Official SBTET pages.', [['Results', sbtet('DiplomaStudentResult')], ['Attendance', sbtet('StudentAttendance')], ['Exam fee', sbtet('DiplomaFeePayment')], ['Hall ticket', sbtet('DiplomaHallticket')], ['Feedback', sbtet('StudentFeedback')]]],
    ['Online learning', 'Spoken Tutorial courses and virtual classrooms for MOOCs.', [['SWAYAM', 'https://swayam.gov.in/']]],
  ]],
  infrastructure: ['Infrastructure', [
    ['Campus', '19.63 acre green campus with academic and administrative blocks, a separate Computer Science block and e-classrooms.'],
    ['Labs and computers', 'Laboratories, a Skill Development Center and a Training and Placements Cell.'],
    ['Library', 'Books for all disciplines, journals, a reading room with e-corner, an e-library and a reference section of more than 1500 volumes. Students may use it for two hours after college.'],
    ['Sports', 'Athletics, Kabaddi, Kho-Kho, Volleyball, Shuttle, Tennikoit, Carroms, Chess and Table Tennis, under the Physical Director.'],
    ['Boys hostels', 'Ganga, Godavari and Manjeera hostels, 100 seats each (300 seats, student management).'],
    ['Girls hostels', 'Saraswathi (120) and Yamuna (110) hostels, 230 seats (student management).'],
    ['NCC and NSS', 'Active NCC and NSS units with regular camps and certificate tests.'],
    ['Safety', 'Ragging-free campus, CCTV surveillance and biometric attendance. Food safety licence 13625009000454.'],
  ]],
  admissions: ['Admissions', [
    ['POLYCET', 'Diploma admissions through POLYCET.', [['Apply / results', 'https://polycet.sbtet.telangana.gov.in/']]],
    ['Intake', `${TOTAL_INTAKE} seats across six diploma programmes.`],
    ['Fee structure', 'Tuition ₹2,000; Special fee ₹1,800; PDMF ₹1,000; Telangana Haritha Nidhi ₹100; Insurance ₹180. Total ₹5,080.', [['Fee account details', notice('Not_1774593289010_img.pdf')]]],
  ]],
  achievements: ['Achievements', [
    ['NBA accreditation', 'Computer Science and Engineering is listed as accredited until 2026.', [['Certificate', notice('Not_1761730344669_img.pdf')]]],
    ['ISO 9001:2015', 'Certified for technical educational services.'],
    ['Srujana Tech Fest 2020', 'College winners.', [['View', notice('6061.jpg')]]],
  ]],
  alumni: ['Alumni', [['Alumni groups', 'The institute is supported by its alumni groups.']]],
  notifications: ['Notifications', notifications.map(n => [n.title, n.cat, [['Open', n.url]]])],
};
