import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';
import { useAuth } from './context/AuthContext';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));

export default function App() {
  const { token, role } = useAuth();
  return <><NavBar /><Routes><Route path="/" element={token ? <Navigate to={role === 'doctor' ? '/doctor' : '/my-appointments'} replace /> : <LoginPage />} /><Route path="/book" element={<ProtectedRoute><BookAppointmentPage /></ProtectedRoute>} /><Route path="/my-appointments" element={<ProtectedRoute><MyAppointmentsPage /></ProtectedRoute>} /><Route path="/doctor" element={<ProtectedRoute role="doctor"><Suspense fallback={<main className="page"><p>Loading doctor tools…</p></main>}><DoctorPanel /></Suspense></ProtectedRoute>} /><Route path="*" element={<Navigate to="/" replace />} /></Routes></>;
}
