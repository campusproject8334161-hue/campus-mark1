import { useStudentName } from '../../hooks/useAttendance';
// "NAME · PIN" using the real SBTET name; just the PIN while loading or when SBTET has no name.
export default function HeaderIdentity({ pin }) {
  const { name } = useStudentName(pin);
  return <span className="hidden text-sm text-mute sm:block">{name ? `${name} · ` : ''}{pin}</span>;
}
