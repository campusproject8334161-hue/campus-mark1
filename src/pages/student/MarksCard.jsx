import { Fragment, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { buildMarksCard, cellText } from '../../data/academic/results';

// Print-only marks card laid out like the official SBTET Telangana printout. What it prints comes from buildMarksCard(), which only rearranges the sheet the
// Results API returned (already checked against the requested PIN and selection in resultsApi.js): nothing is invented.
// It is rendered in a portal outside #root and hidden on screen. printMarksCard() switches print mode on, so the browser prints ONLY this card (no sidebar,
// header, form or buttons), then switches it off again. "Save as PDF" in the print dialog produces the PDF, so no PDF library is needed.
const BODY_CLASS = 'print-marks-card', STYLE_ID = 'marks-card-page-style';
const LOGO = '/sbtet-logo.png'; // file: public/sbtet-logo.png (a plain circle is shown if it is missing)
const ALIGN = { left: 'mc-l', center: 'mc-c', right: 'mc-r' };
const ABBREVIATIONS = 'R - Regular Exam | S - Supplementary Exam | P - Pass | F - Fail | MP - MalPractice | W - Wanting | UE - Under Evaluation';
// Column widths in percent, measured from the official printout.
const INFO_WIDTHS = [16.5, 33.2, 10.5, 6.9, 21.9, 11];
const COLLEGE_WIDTHS = [31.4, 68.6];
const MARK_WIDTHS = [8, 18.1, 8.8, 5.4, 5.7, 7.3, 5, 8.2, 5.6, 9.5, 8.8, 9.6];

// Column widths follow the columns actually printed: a Mid card has no COURSE CREDITS (index 2) or CREDITS EARNED (index 10).
const markWidths = columns => (columns.some(c => c.key === 'MaxCredits') ? MARK_WIDTHS : MARK_WIDTHS.filter((_, i) => i !== 2 && i !== 10));

const reset = () => { document.body.classList.remove(BODY_CLASS); document.getElementById(STYLE_ID)?.remove(); };

// 21-12-2026 19:04:51 GMT+0530 (India Standard Time), taken at the moment of printing.
const stamp = (d = new Date()) => { const p = n => String(n).padStart(2, '0'); return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${d.toTimeString()}`; };

export function printMarksCard() {
  reset();
  const page = document.createElement('style'); // added only while printing, so normal printing of other pages keeps the browser's default page
  page.id = STYLE_ID; page.textContent = '@page{size:A4 portrait;margin:10mm}';
  document.head.appendChild(page);
  document.body.classList.add(BODY_CLASS);
  const time = document.querySelector('.mc-time');
  if (time) time.textContent = stamp();
  window.addEventListener('afterprint', reset, { once: true });
  window.print();
}

const Cols = ({ widths }) => <colgroup>{widths.map((w, i) => <col key={i} style={{ width: `${w}%` }} />)}</colgroup>;

// A header row and a value row, used for the two student information blocks.
const Grid = ({ fields, widths }) => <table className="mc-info">
  <Cols widths={widths} />
  <thead><tr>{fields.map(([l]) => <th key={l} scope="col">{l}</th>)}</tr></thead>
  <tbody><tr>{fields.map(([l, v]) => <td key={l}>{v}</td>)}</tr></tbody>
</table>;

const Marks = ({ columns, rows, totals, widths }) => <table className="mc-marks">
  {widths && <Cols widths={widths} />}
  <thead><tr>{columns.map(c => <th key={c.key} scope="col">{c.label}</th>)}</tr></thead>
  <tbody>{rows.map((r, i) => <tr key={i}>{columns.map(c => <td key={c.key} className={ALIGN[c.align] || 'mc-l'}>{cellText(r[c.key])}</td>)}</tr>)}</tbody>
  {totals && <tbody className="mc-totals">
    {[['Semester Total:', totals.semester], ['Course Total:', totals.course]].map(([l, [credits, earned, points]]) => <tr key={l}>
      <th scope="row" colSpan={2}>{l}</th><td>{credits}</td><td colSpan={7} /><td>{earned}</td><td>{points}</td>
    </tr>)}
    <tr><td colSpan={10} className="mc-open-r">Semester Grade Point Average(SGPA)</td><td className="mc-open-l">{totals.fraction}</td><td>{totals.sgpa}</td></tr>
    <tr><td colSpan={11}>Result</td><td className="mc-b">{totals.result}</td></tr>
  </tbody>}
</table>;

// Consolidated record only: its overall figures.
const Footer = ({ cells }) => <table className="mc-foot">
  <thead><tr>{cells.map(([l], i) => <th key={i} scope="col">{l}</th>)}</tr></thead>
  <tbody><tr>{cells.map(([, v], i) => <td key={i}>{v}</td>)}</tr></tbody>
</table>;

export default function MarksCard({ d }) {
  const [noLogo, setNoLogo] = useState(false);
  useEffect(() => reset, []); // leaving the page can never leave print mode switched on
  const m = buildMarksCard(d);
  if (!m) return null;
  const pairs = []; for (let i = 0; i < m.fields.length; i += 2) pairs.push(m.fields.slice(i, i + 2));

  return createPortal(<div className="marks-card-root"><article className="mc" aria-label="Marks card">
    <header className="mc-head">
      {noLogo ? <div className="mc-logo mc-logo-missing" aria-hidden="true" /> : <img className="mc-logo" src={LOGO} alt="" onError={() => setNoLogo(true)} />}
      <div><h1 className="mc-title">{m.title}</h1><p className="mc-sub">{m.subtitle}</p></div>
    </header>

    {m.semesters ? <>
      <table className="mc-pairs"><tbody>{pairs.map((pair, i) => <tr key={i}>{pair.map(([l, v]) => <Fragment key={l}><th scope="row">{l}</th><td>{v}</td></Fragment>)}</tr>)}</tbody></table>
      {m.footer && <Footer cells={m.footer} />}
      {m.semesters.map((s, i) => <section key={i} className="mc-block">
        <h2 className="mc-sem">{s.title}{s.note && <span> · {s.note}</span>}</h2>
        {s.rows.length ? <Marks columns={m.columns} rows={s.rows} /> : <p>SBTET returned no subjects for this semester.</p>}
      </section>)}
    </> : <>
      <Grid fields={m.fields.slice(0, 6)} widths={INFO_WIDTHS} />
      <Grid fields={m.fields.slice(6)} widths={COLLEGE_WIDTHS} />
      <Marks columns={m.columns} rows={m.rows} totals={m.totals} widths={markWidths(m.columns)} />
    </>}

    <p className="mc-legend"><b>Abbreviations:</b> {ABBREVIATIONS}</p>
    <p className="mc-time" />
    <p className="mc-note">Printed from the college portal using data returned by TS SBTET. This printout is not an official SBTET document.</p>
  </article></div>, document.body);
}
