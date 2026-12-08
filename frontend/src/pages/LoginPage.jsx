import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export default function LoginPage() {
  const [register, setRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [message, setMessage] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const change = event => setForm({ ...form, [event.target.name]: event.target.value });
  async function submit(event) {
    event.preventDefault(); setMessage('');
    try {
      if (register) {
        const response = await fetch(`${API}/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
        const body = await response.json();
        if (!response.ok) throw new Error(Array.isArray(body.message) ? body.message.join(', ') : body.message);
        setRegister(false); setMessage('Registration complete. Please log in.'); return;
      }
      const response = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: form.email, password: form.password }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message);
      login(body.user, body.token); navigate(body.user.role === 'doctor' ? '/doctor' : '/my-appointments');
    } catch (error) { setMessage(error.message || 'Unable to continue'); }
  }
  return <main className="auth-page"><section className="auth-card"><div className="eyebrow">CLINIC APPOINTMENTS</div><h1>{register ? 'Create your account' : 'Welcome to MediSlot'}</h1><p className="muted">Book care with less waiting.</p><form onSubmit={submit}>{register && <label>Name<input name="name" value={form.name} onChange={change} required /></label>}<label>Email<input type="email" name="email" value={form.email} onChange={change} required /></label>{register && <label>Phone<input name="phone" value={form.phone} onChange={change} pattern="\d{10}" required /></label>}<label>Password<input type="password" name="password" value={form.password} onChange={change} required /></label><button className="primary" type="submit">{register ? 'Register' : 'Log in'}</button></form>{message && <p className="message">{message}</p>}<button className="switch" onClick={() => { setRegister(!register); setMessage(''); }}>{register ? 'Already have an account? Log in' : 'New to MediSlot? Register'}</button></section></main>;
}
