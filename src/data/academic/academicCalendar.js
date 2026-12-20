// Configurable calendar: academic year starts in June; odd semesters run June-December, even January-May.
export const calendar = { startMonth:6, oddThroughMonth:12 };
export const academicStartYear = d => (d.getMonth()+1 >= calendar.startMonth ? d.getFullYear() : d.getFullYear()-1);
export const isOddTerm = d => { const m=d.getMonth()+1; return m>=calendar.startMonth && m<=calendar.oddThroughMonth; };
