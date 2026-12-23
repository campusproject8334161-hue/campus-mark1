// Applies what the Super Admin saved on top of the built-in content, once, before the first render.
// Anything not set in the dashboard keeps its built-in value.
import { college, events, gallery, pages } from './collegeData';
import { about } from './officialData';
import { faculty } from './faculty/facultyData';

// The list as shipped, kept so the dashboard can still edit or restore anyone.
export const builtInFaculty = faculty.map(f => ({ ...f, roles: { ...f.roles } }));

export async function loadSiteContent() {
  try {
    const r = await fetch('/api/site', { signal: AbortSignal.timeout(1500) });
    const { ok, data } = await r.json();
    if (!ok) return;
    const s = data.settings;
    Object.assign(college, s);
    if (s.aboutIntro) about.intro = pages.about[1][0][1] = s.aboutIntro;
    if (s.principalMessage) about.principal = pages.about[1][3][1] = s.principalMessage;
    for (const row of data.faculty) {
      const i = faculty.findIndex(f => f.id === row.id);
      if (row.hidden) { if (i >= 0) faculty.splice(i, 1); continue; }
      const old = faculty[i];
      const person = { ...old, id: row.id, name: row.name, qualification: row.qualification, since: row.since ?? '', roles: { ...old?.roles, [row.grp]: row.designation } };
      if (old) faculty[i] = person; else faculty.push(person);
    }
    if (data.events.length) events.splice(0, events.length, ...data.events.map(e => [e.title, e.date, e.details, e.file]));
    const shots = data.photos.filter(p => p.section === 'gallery');
    if (shots.length) gallery.splice(0, gallery.length, ...shots.map(p => ({ src: p.src, alt: p.caption || 'College photo' })));
  } catch { /* backend offline: show the built-in content */ }
}
