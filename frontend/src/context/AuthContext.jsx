import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);
function readAuth() {
  try { return JSON.parse(localStorage.getItem('medislot-auth') || 'null'); }
  catch { return null; }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => readAuth() || { user: null, token: null, role: null });
  const login = useCallback((user, token) => {
    const next = { user, token, role: user.role };
    setAuth(next);
    localStorage.setItem('medislot-auth', JSON.stringify(next));
  }, []);
  const logout = useCallback(() => {
    setAuth({ user: null, token: null, role: null });
    localStorage.removeItem('medislot-auth');
  }, []);
  const value = useMemo(() => ({ ...auth, login, logout }), [auth, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
