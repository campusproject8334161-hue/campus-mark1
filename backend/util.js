// SBTET sometimes returns JSON that is itself a JSON string; unwrap up to twice.
export function parseUpstream(text) {
  let raw = JSON.parse(text);
  for (let i = 0; i < 2 && typeof raw === 'string'; i++) raw = JSON.parse(raw);
  return raw;
}

// Base URL of SBTET's Results controller. Read lazily so tests can point it at a fake upstream.
export const resultsBase = () => process.env.SBTET_RESULTS_BASE || 'https://www.sbtet.telangana.gov.in/api/api/Results';
