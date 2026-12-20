// Scheme ids can be overridden per deployment (SBTET_SCHEME_C24, SBTET_SCHEME_C26). Read lazily so tests can set them.
import { schemeByKey } from '../src/data/academic/sbtetSchemes.js';

export function schemeIdFor(key) {
  const s = schemeByKey(key);
  if (!s) return null;
  const v = process.env[s.env];
  return v !== undefined && /^\d{1,4}$/.test(String(v).trim()) && Number(v) > 0 ? Number(v) : s.schemeId;
}
