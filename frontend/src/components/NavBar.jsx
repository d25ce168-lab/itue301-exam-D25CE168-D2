import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  if (!token) return null;
  return <nav className="nav"><Link className="brand" to={user?.role === 'doctor' ? '/doctor' : '/my-appointments'}>MediSlot</Link>{pathname !== '/doctor' && <div className="links"><Link to="/book">Book</Link><Link to="/my-appointments">My appointments</Link>{user?.role === 'doctor' && <Link to="/doctor">Doctor panel</Link>}<button className="link-button" onClick={() => { logout(); navigate('/'); }}>Log out</button></div>}</nav>;
}
