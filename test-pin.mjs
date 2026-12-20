// PIN structure + classification: two-letter branches unchanged, SCT is three letters. Run: node test-pin.mjs
import { parsePinStructure } from './src/data/academic/pin.js';
import { parseStudentPIN, getStudentAcademicInformation as g } from './src/data/academic/studentClassification.js';
import { BRANCHES } from './src/data/academic/branches.js';
let fail = 0; const t = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`); if (!ok) fail++; };
const d = new Date('2026-12-19');

// every branch's own code must be a structurally valid PIN, with the right letter count
for (const [key, b] of Object.entries(BRANCHES)) for (const c of b.pinCodes) {
  const r = parsePinStructure(`24005-${c}-001`);
  t(`${key}: ${c} parses (${c.length} letters)`, r.ok && r.branchCode === c && r.admissionYear === 2024 && r.collegeCode === '005' && r.roll === '001', JSON.stringify(r.ok ? r : r.error));
}
t('only SCT has three letters', Object.entries(BRANCHES).every(([k, b]) => b.pinCodes.every(c => c.length === (k === 'SCT' ? 3 : 2))));

const s = parsePinStructure('24005-SCT-001');
t('SCT fields: year/college/branch/roll', s.ok && s.admissionYear === 2024 && s.collegeCode === '005' && s.branchCode === 'SCT' && s.roll === '001');
const s2 = parsePinStructure('  25005-sct-123 ');
t('SCT trimmed + upper-cased', s2.ok && s2.pin === '25005-SCT-123' && s2.roll === '123' && s2.admissionYear === 2025);
t('CS / EC two-letter still parse', parsePinStructure('24005-CS-001').branchCode === 'CS' && parsePinStructure('24005-EC-001').branchCode === 'EC');
t('classification re-uses the same parser', parseStudentPIN('24005-SCT-001').branchCode === 'SCT');

const bad = (n, pin, code) => { const r = parsePinStructure(pin); t(n, !r.ok && r.error.code === code, r.ok ? 'accepted!' : r.error.code); };
bad('3-letter code for a 2-letter branch rejected', '24005-CSE-001', 'FORMAT');
bad('unknown 3-letter code rejected', '24005-XYZ-001', 'FORMAT');
bad('1-letter code rejected', '24005-C-001', 'FORMAT');
bad('4-letter code rejected', '24005-SCTT-001', 'FORMAT');
bad('digits in branch rejected', '24005-S1T-001', 'FORMAT');
bad('2-digit roll rejected', '24005-SCT-01', 'FORMAT');
bad('4-digit roll rejected', '24005-SCT-0001', 'FORMAT');
bad('empty', '   ', 'EMPTY');

// classification
const ok = r => r.ok ? `${r.profile.branchKey}|${r.profile.regulation}|${r.profile.yearLabel}|S${r.profile.semester}` : `ERR:${r.error.code}`;
t('26005-SCT-001 => SCT, C-26, first year', ok(g('26005-SCT-001', { date: d })) === 'SCT|C-26|First Year|S1', ok(g('26005-SCT-001', { date: d })));
t('24005-SCT-001 => not offered under C-24 (valid format, SCT exists only in C-26)', ok(g('24005-SCT-001', { date: d })) === 'ERR:UNSUPPORTED');
t('old provisional SC code is no longer accepted', ok(g('26005-SC-001', { date: d })) === 'ERR:BRANCH');
t('regression: CS C-24 third year', ok(g('24005-CS-001', { date: d })) === 'CSE|C-24|Third Year|S5');
t('regression: EC / EE / ME / CE / ES', ['EC', 'EE', 'ME', 'CE', 'ES'].every(c => g(`24005-${c}-001`, { date: d }).ok));
t('profile carries no demo name / phone / email', (() => { const p = g('24005-CS-001', { date: d }).profile; return !('name' in p) && !('phone' in p) && !('email' in p); })());
console.log(fail ? `\n${fail} FAILED` : '\nAll PIN tests passed'); process.exit(fail ? 1 : 0);
