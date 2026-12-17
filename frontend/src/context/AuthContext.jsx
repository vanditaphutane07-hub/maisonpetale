import { createContext, useContext, useEffect, useState } from 'react';
import { setUnauthorizedHandler } from '../api';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [role, setRole] = useState(() => localStorage.getItem('role') || 'user');
  const [user, setUser] = useState(() => readStoredUser());

  const login = (authData) => {
    const userObj = {
      name: authData.name || '',
      email: authData.email || '',
      role: authData.role || 'user',
      profilePic: authData.profilePic || ''
    };
    localStorage.setItem('token', authData.token);
    localStorage.setItem('role', userObj.role);
    localStorage.setItem('user', JSON.stringify(userObj));
    setToken(authData.token);
    setRole(userObj.role);
    setUser(userObj);
  };

  const updateUser = (partialUser) => {
    setUser((prev) => {
      const next = { ...(prev || {}), ...partialUser };
      localStorage.setItem('user', JSON.stringify(next));
      return next;
    });
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('user');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    setToken('');
    setRole('user');
    setUser(null);
  };

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        role,
        user,
        isAuthenticated: Boolean(token),
        login,
        logout,
        updateUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
