// SINGLE SOURCE OF TRUTH for faculty. The Faculty page and the department pages both read from here.
// Source: "INSTITUTION STAFF SETAILS 2025-26.xlsx", gazetted teaching staff tab only. Names, designations and qualifications are spelled as in the sheet.
// HOD in-charge details and the spellings "A SAMMAIAH" and "V LAXMI NARSAIAH" were supplied by the project owner and replace the sheet's spellings.
// NOT included: the "KEY LIST NON GAZ" tab (could not be read). No email, phone or photo was found, so none is stored.
// Row: [name, designation, qualification, year of joining this institution]
const sheet = {
  'civil-engineering': [
    ['P. RAJANNA', 'Sr.Lecturer', 'M.Tech.', 1999], ['CH.SHIVA KUMAR GOUD', 'Lecturer', 'B.Tech.', 2025], ['B.JAILSINGH', 'Lecturer', 'M.Tech.', 2025],
  ],
  'electronics-communication-engineering': [
    ['A SAMMAIAH', 'Sr.Lecturer', 'M.Tech.', 2012], ['A. VENKATESH', 'Lecturer', 'B.Tech.', 2016], ['K. GOPAL NAIK', 'Lecturer', 'B.Tech.', 2008],
    ['R. NARESH', 'Lecturer', 'M.Tech.', 2009], ['K NAGARAJU', 'Lecturer', 'B.Tech.', 2010], ['CH MAMATHA', 'Lecturer', 'M.Tech.', 2023],
    ['N. VIJITHA', 'Lecturer', 'B.Tech.', 2021], ['M.A.ARUNAJYOTHI', 'Lecturer', 'B.Tech.', 2011], ['J SUNITHA', 'Lecturer', 'B.Tech.', 2007],
    ['D SAVITHA RANI', 'Lecturer', 'B.Tech.', 2023], ['G SHIVSHANKER', 'Lecturer', 'M.Tech.', 2023], ['K.PRASHANTH', 'Lecturer', 'B.Tech.', 2025],
    ['B. SRUJAN KUMAR', 'Lecturer', 'B.Tech.', 2025],
  ],
  'electrical-electronics-engineering': [
    ['G.KIRAN KUMAR', 'Lecturer', 'B.Tech.', 2018], ['C.PRADEEP REDDY', 'Lecturer', 'B.Tech.', 2024], ['T.CHINNA RAMA KRISHNA', 'Lecturer', 'B.Tech.', 2024],
    ['I YELLAIAH', 'Lecturer', 'B.Tech.', 2018], ['A.MOHAN', 'Lecturer', 'B.Tech.', 2010], ['D.KISHAN', 'Lecturer', 'B.Tech.', 2018],
    ['R.RAVI', 'Lecturer', 'B.Tech.', 2018], ['D.VENKATAPATHI RAJU', 'Lecturer', 'B.Tech.', 2008],
  ],
  'mechanical-engineering': [
    ['V LAXMI NARSAIAH', 'W.Superintendent', 'M.E.', 2012], ['G.RAGHAVENDER', 'Sr.Lecturer', 'M.Tech.', 2013], ['S.RAJU', 'Lecturer', 'B.Tech.', 2018],
    ['D.VINOD KUMAR', 'Lecturer', 'B.Tech.', 2009], ['B.PRAVEEN KUMAR', 'Lecturer', 'M.Tech.', 2013], ['MD AYUB', 'Lecturer', 'B.Tech.', 2010],
    ['R.SRIKANTH', 'Lecturer', 'M.E.', 2018], ['J.SHRAVANI', 'Lecturer', 'B.Tech.', 2025],
  ],
  'computer-engineering': [
    ['NITIN PAWAR', 'Sr.Lecturer', 'M.Tech.', 2001], ['T.NARESH KUMAR', 'Lecturer', 'M.Tech.', 2018], ['K. BHANU CHANDHER', 'Lecturer', 'B.Tech.', 2010],
  ],
  'general-section': [
    ['P.AKHILANDESHWARI', 'Sr.Lecturer in Maths', 'M.Sc.', 1991], ['R.ANITHA', 'Sr.Lecturer in Physics', 'Ph.D', 2021], ['RAMESH DAYALA', 'Lecturer in Chemistry', 'M.Sc.', 2025],
    ['V.YASHASRI', 'Lecturer in English', 'M.A.', 2013], ['T.RAVINDAR', 'Lecturer in English', 'M.A.', 2008], ['L.GOVIND', 'Lecturer in English', 'M.A.', 2010],
    ['B.RAMCHANDER', 'Lecturer in Maths', 'M.Sc.', 2008], ['M. VENKANNA', 'Lecturer in Maths', 'M.Sc.', 2023], ['K.SUREKHA', 'Lecturer CHEMISTRY', 'M.Sc.', 2025],
    ['V.MOUNIKA', 'Lecturer Physics', 'M.Sc.', 2025], ['M.SAMATHA', 'Lecturer in CSE', 'B.Tech.', 2025], ['R.RAJITHA', 'Lecturer in Maths', 'M.Sc.', 2025],
    ['P.SANDEEP', 'Librarian', 'M.L.I.Sc', 2022],
  ],
};

// P.BHARATHI appears twice in the sheet (Principal, and Head of Section in EEE): one record with two roles.
const principal = { id: 'p-bharathi', name: 'P.BHARATHI', qualification: 'M.Tech.', since: 2024, roles: { administration: 'Principal', 'electrical-electronics-engineering': 'Head of Section' } };

const toId = name => name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
export const faculty = [principal, ...Object.entries(sheet).flatMap(([group, rows]) =>
  rows.map(([name, designation, qualification, since]) => ({ id: toId(name), name, qualification, since, roles: { [group]: designation } })))];

// In-charge heads: group, name, post code and mobile. Someone not already in the group (ES) is added to it.
[
  ['civil-engineering', 'P. RAJANNA', 'HCE', '9885030466'], ['computer-engineering', 'NITIN PAWAR', 'HCS', '9247571627'],
  ['electronics-communication-engineering', 'A SAMMAIAH', 'HEC', '9908043090'], ['embedded-systems', 'A. VENKATESH', 'HES', '9493156041'],
  ['mechanical-engineering', 'V LAXMI NARSAIAH', 'DME', '9948103978'],
].forEach(([group, name, code, mobile]) => {
  const person = faculty.find(f => f.name === name);
  person.roles[group] ??= Object.values(person.roles)[0];
  person.inCharge = { ...person.inCharge, [group]: { code, mobile } };
});

const isHead = (person, group) => Boolean(person.inCharge?.[group]) || /^head of/i.test(person.roles[group] ?? '');
// Members of one group, with a listed head first; otherwise sheet order.
export const membersOf = group => faculty.filter(f => group in f.roles).sort((a, b) => isHead(b, group) - isHead(a, group));
export const headOf = group => faculty.find(f => isHead(f, group)) ?? null;
const plain = s => s.toLowerCase().replace(/[^a-z]/g, '');
export const matchesName = (person, query) => plain(person.name).includes(plain(query));
