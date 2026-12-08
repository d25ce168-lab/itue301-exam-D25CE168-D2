import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
const slots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]); const [loading, setLoading] = useState(true); const [message, setMessage] = useState('');
  const [form, setForm] = useState({ doctorId: '', date: '', timeSlot: slots[0], visitType: 'in-person' });
  useEffect(() => { fetch(`${API}/doctors`).then(async r => { if (r.status === 401) { logout(); navigate('/'); return; } const b = await r.json(); if (!r.ok) throw new Error(b.message); setDoctors(b.data); }).catch(e => setMessage(e.message)).finally(() => setLoading(false)); }, [logout, navigate]);
  const doctor = useMemo(() => doctors.find(item => item._id === form.doctorId), [doctors, form.doctorId]);
  const payable = doctor ? (form.visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee) : 0;
  const change = event => setForm({ ...form, [event.target.name]: event.target.value });
  async function submit(event) { event.preventDefault(); setMessage(''); const response = await fetch(`${API}/appointments`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(form) }); const body = await response.json(); if (response.status === 401) { logout(); navigate('/'); return; } setMessage(response.ok ? `Appointment booked: ${body.data.appointmentNo}` : (Array.isArray(body.message) ? body.message.join(', ') : body.message)); }
  if (loading) return <main className="page"><p>Loading doctors…</p></main>;
  return <main className="page narrow"><div className="eyebrow">NEW VISIT</div><h1>Book an appointment</h1><p className="muted">Choose a doctor, time and visit type.</p><form className="panel form" onSubmit={submit}><label>Doctor<select name="doctorId" value={form.doctorId} onChange={change} required><option value="">Select a doctor</option>{doctors.map(item => <option key={item._id} value={item._id} disabled={!item.isAvailable}>{item.name} · {item.specialization} · ₹{item.consultationFee}{!item.isAvailable ? ' · unavailable' : ''}</option>)}</select></label><label>Date<input type="date" name="date" value={form.date} min={new Date().toISOString().slice(0, 10)} onChange={change} required /></label><label>Time slot<select name="timeSlot" value={form.timeSlot} onChange={change}>{slots.map(slot => <option key={slot}>{slot}</option>)}</select></label><label>Visit type<select name="visitType" value={form.visitType} onChange={change}><option value="in-person">In-person</option><option value="video">Video</option></select></label><div className="fee">Payable fee: ₹{payable}</div><button className="primary" type="submit">Confirm appointment</button>{message && <p className="message">{message}</p>}</form></main>;
}
