// Faculty data checks. Run: node test-faculty.mjs
import { faculty, membersOf, headOf, matchesName } from './src/data/faculty/facultyData.js';
import { FACULTY_GROUPS, slugForDepartment } from './src/data/faculty/facultyDepartments.js';
import { departments } from './src/data/collegeData.js';
let fail = 0; const t = (n, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n}`); if (!ok) fail++; };
const counts = Object.fromEntries(FACULTY_GROUPS.map(g => [g.slug, membersOf(g.slug).length]));
t('F1 49 unique people', faculty.length === 49 && new Set(faculty.map(f => f.id)).size === 49);
t('F2 group counts match the sheet', JSON.stringify(Object.values(counts)) === '[1,3,3,8,9,13,0,1,13]');
t('F3 every role belongs to a known group', faculty.every(f => Object.keys(f.roles).every(k => k in counts)));
t('F4 every department has a page slug', departments.every(d => slugForDepartment(d.name)));
t('F5 six groups have a head; ES is A. VENKATESH', headOf('embedded-systems')?.name === 'A. VENKATESH' && headOf('electrical-electronics-engineering')?.name === 'P.BHARATHI' && FACULTY_GROUPS.filter(g => headOf(g.slug)).length === 6);
t('F6 search ignores case, dots and spaces', faculty.filter(f => matchesName(f, 'p rajanna')).length === 1);
console.log(fail ? `\n${fail} FAILED` : '\nAll faculty tests passed'); process.exit(fail ? 1 : 0);
