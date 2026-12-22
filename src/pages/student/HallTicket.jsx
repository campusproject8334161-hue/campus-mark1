import { CreditCard, Download, ExternalLink, MessageSquareText } from 'lucide-react';
import { useStudent } from '../../context/StudentContext';
import ContextBar from '../../components/common/ContextBar';

const BASE = 'https://www.sbtet.telangana.gov.in/index.html#!/index/';
const STEPS = [
  [MessageSquareText, 'Submit Feedback', 'Complete the required student feedback process before proceeding.', 'Submit Feedback', 'StudentFeedback'],
  [CreditCard, 'Fee Payment', 'Complete the required examination fee payment.', 'Pay Examination Fee', 'DiplomaFeePayment'],
  [Download, 'Download Hall Ticket', 'Download your examination hall ticket from the official portal.', 'Download Hall Ticket', 'DiplomaHallticket'],
];

export default function HallTicket() {
  const p = useStudent().info.profile;
  return <>
    <div className="mb-5"><h1 className="mb-2 text-2xl font-bold text-navy">Hall Ticket – Examination Process</h1><ContextBar p={p} /></div>
    <ol className="grid gap-4 md:grid-cols-3">{STEPS.map(([Icon, title, text, button, path], i) => <li key={path} className="card flex flex-col">
      <div className="flex items-center justify-between">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-brand"><Icon size={22} aria-hidden="true" /></span>
        <span className="text-3xl font-bold text-navy">0{i + 1}</span>
      </div>
      <h2 className="mt-4 font-semibold text-navy">{title}</h2>
      <p className="mb-4 mt-1 text-sm text-mute">{text}</p>
      <a href={BASE + path} target="_blank" rel="noopener noreferrer" className="btn-primary mt-auto">{button}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span></a>
    </li>)}</ol>
  </>;
}
