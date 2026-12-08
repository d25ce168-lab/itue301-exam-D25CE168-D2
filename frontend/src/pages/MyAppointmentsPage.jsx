import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth(); const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [status, setStatus] = useState('All'); const [type, setType] = useState('All');
  useEffect(() => { async function load() { try { const response = await fetch(`${API}/appointments/my`, { headers: { Authorization: `Bearer ${token}` } }); if (response.status === 401) { logout(); navigate('/'); return; } if (!response.ok) throw new Error(); const body = await response.json(); setAppointments(body.data); } catch (_) { setError('Unable to load your appointments. Please try again.'); } finally { setLoading(false); } } load(); }, [token, logout, navigate]);
  async function cancel(appointmentNo) { const appointment = appointments.find(item => item.appointmentNo === appointmentNo); if (!appointment) return; const response = await fetch(`${API}/appointments/${appointment._id}/cancel`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } }); const body = await response.json(); if (response.ok) setAppointments(items => items.map(item => item._id === appointment._id ? body.data : item)); else setError(body.message || 'Unable to cancel appointment.'); }
  const filtered = useMemo(() => appointments.filter(item => (status === 'All' || item.status === status) && (type === 'All' || item.visitType === type)), [appointments, status, type]);
  return <main className="page"><div className="page-heading"><div><div className="eyebrow">YOUR CARE PLAN</div><h1>My appointments</h1></div><div className="filters"><label>Status<select value={status} onChange={e => setStatus(e.target.value)}><option>All</option>{['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'].map(value => <option key={value}>{value}</option>)}</select></label><label>Visit type<select value={type} onChange={e => setType(e.target.value)}><option>All</option><option>in-person</option><option>video</option></select></label></div></div>{loading && <p>Loading appointments…</p>}{error && <p className="error">{error}</p>}{!loading && !error && filtered.length === 0 && <div className="empty panel">No appointments match these filters.</div>}<div className="appointment-grid">{filtered.map(item => <AppointmentCard key={item._id} appointmentNo={item.appointmentNo} doctorName={item.doctorId?.name || 'Doctor'} date={item.date} timeSlot={item.timeSlot} visitType={item.visitType} status={item.status} fee={item.fee} onCancel={cancel} />)}</div></main>;
}
