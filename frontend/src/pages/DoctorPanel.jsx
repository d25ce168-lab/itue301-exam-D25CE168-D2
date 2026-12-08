import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
const nextSteps = { booked: ['checked-in', 'Check in'], 'checked-in': ['in-consultation', 'Start consultation'], 'in-consultation': ['completed', 'Complete visit'] };
const colours = { booked: 'blue', 'checked-in': 'teal', 'in-consultation': 'orange', completed: 'green', cancelled: 'grey' };
const formatDate = value => new Date(value).toLocaleDateString('en-GB', { timeZone: 'UTC' });

export default function DoctorPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async signal => {
    setLoading(true); setError(''); setMessage('');
    try {
      const response = await fetch(`${API}/appointments/doctor`, { headers: { Authorization: `Bearer ${token}` }, signal });
      if (response.status === 401) { logout(); navigate('/'); return; }
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'Unable to load your appointments. Please try again.');
      if (!signal?.aborted) { setDoctor(body.doctor); setAppointments(body.data); }
    } catch (failure) {
      if (failure.name !== 'AbortError') {
        setAppointments([]); setDoctor(null);
        setError(failure.message || 'Unable to load your appointments. Please try again.');
      }
    } finally { if (!signal?.aborted) setLoading(false); }
  }, [token, logout, navigate]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function updateStatus(appointment) {
    const next = nextSteps[appointment.status];
    if (!next || updatingId) return;
    setUpdatingId(appointment._id); setError(''); setMessage('');
    try {
      const response = await fetch(`${API}/appointments/${appointment._id}/status`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: next[0] })
      });
      if (response.status === 401) { logout(); navigate('/'); return; }
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'Unable to update this appointment. Please try again.');
      setAppointments(items => items.map(item => item._id === appointment._id ? body.data : item));
      setMessage(`${appointment.appointmentNo} is now ${body.data.status}.`);
    } catch (failure) { setError(failure.message || 'Unable to update this appointment. Please try again.'); }
    finally { setUpdatingId(null); }
  }

  return <main className="page doctor-page">
    <div className="page-heading"><div><div className="eyebrow">CLINIC OPERATIONS</div><h1>Doctor panel</h1>
      <p className="muted">{doctor?.name || user?.name}{doctor && ` · ${doctor.specialization}`}</p></div>
      <button className="refresh-button" onClick={() => load()} disabled={loading || !!updatingId}>Refresh appointments</button></div>
    <p className="muted">Your appointments, ordered by date and time. Move each visit forward one step at a time.</p>
    {loading && <p role="status">Loading your appointments…</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {message && <p className="message" role="status">{message}</p>}
    {!loading && !error && appointments.length === 0 && <div className="empty panel">No appointments have been booked with you yet.</div>}
    {!loading && <div className="appointment-grid">{appointments.map(appointment => {
      const next = nextSteps[appointment.status];
      return <article className="appointment-card doctor-appointment" key={appointment._id}>
        <div className="card-top"><span className="appointment-no">{appointment.appointmentNo}</span><span className={`pill ${colours[appointment.status] || 'grey'}`}>{appointment.status}</span></div>
        <h2>{appointment.patientId?.name || 'Patient record unavailable'}</h2>
        <p className="muted">Phone: {appointment.patientId?.phone || 'Not provided'}</p>
        <div className="details"><span>{formatDate(appointment.date)}</span><span>{appointment.timeSlot}</span><span>₹{appointment.fee}</span><span className={appointment.visitType === 'video' ? 'video-tag' : ''}>{appointment.visitType === 'video' ? 'VIDEO' : 'In-person'}</span></div>
        {next ? <button className="primary status-button" disabled={!!updatingId} onClick={() => updateStatus(appointment)} aria-label={`${next[1]} for ${appointment.patientId?.name || appointment.appointmentNo}`}>{updatingId === appointment._id ? 'Updating…' : next[1]}</button> : <p className="terminal-status">{appointment.status === 'completed' ? 'Visit completed' : 'Appointment cancelled'}</p>}
      </article>;
    })}</div>}
  </main>;
}
