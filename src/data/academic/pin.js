// Single source of truth for PIN STRUCTURE: YYCCC-BRANCH-NNN. Pure, no UI, no network.
// Used by the frontend (classification, API services) AND by backend/server.js, so the two cannot drift apart.
// Branch codes are two letters, except codes configured with three letters in branches.js (currently SCT).
import { BRANCHES } from './branches.js';

const err = (code, message) => ({ ok: false, error: { code, message } });
export const threeLetterBranchCodes = () => new Set(Object.values(BRANCHES).flatMap(b => b.pinCodes).filter(c => c.length === 3));
const HINT = 'It should look like 24005-CS-001.';

export function parsePinStructure(raw) {
  const pin = String(raw ?? '').trim().toUpperCase();
  if (!pin) return err('EMPTY', 'Enter your Student PIN to continue.');
  const m = /^(\d{2})(\d{3})-([A-Z]{2,3})-(\d{3})$/.exec(pin);
  if (!m) return err('FORMAT', `Invalid PIN format. ${HINT}`);
  const branchCode = m[3];
  if (branchCode.length === 3 && !threeLetterBranchCodes().has(branchCode))
    return err('FORMAT', `Invalid branch code "${branchCode}". Only ${[...threeLetterBranchCodes()].join(', ')} uses three letters; other branches use two. ${HINT}`);
  return { ok: true, pin, admissionYear: 2000 + Number(m[1]), collegeCode: m[2], branchCode, roll: m[4] };
}
