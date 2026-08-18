import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

const STORAGE_USER_KEY = 'emergencynet_user';
const STORAGE_TOKEN_KEY = 'emergencynet_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pendingUser, setPendingUser] = useState(null);

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem(STORAGE_TOKEN_KEY);
      const savedUser = localStorage.getItem(STORAGE_USER_KEY);

      if (savedToken && savedUser) {
        try {
          setUser(JSON.parse(savedUser));
          // Verify with backend
          const res = await api.get('/auth/me');
          setUser(res.data);
          localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(res.data));
        } catch (err) {
          console.warn('Session verification notice:', err.response?.data?.message || err.message);
          if (err.response?.status === 401 || err.response?.status === 403) {
            localStorage.removeItem(STORAGE_TOKEN_KEY);
            localStorage.removeItem(STORAGE_USER_KEY);
            setUser(null);
          }
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token, ...userData } = res.data;

      localStorage.setItem(STORAGE_TOKEN_KEY, token);
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(userData));
      setUser(userData);
      setPendingUser(null);
      return userData;
    } catch (err) {
      if (err.response?.status === 403) {
        const errorData = err.response.data;
        if (errorData.status === 'PENDING') {
          setPendingUser(errorData.user || { email, status: 'PENDING' });
        }
        throw new Error(errorData.message || 'Account awaiting admin verification');
      }
      throw new Error(err.response?.data?.message || 'Invalid email or password');
    }
  };

  const register = async (registrationData) => {
    try {
      const res = await api.post('/auth/register', registrationData);
      if (res.data.token) {
        // Auto-verified (e.g. Patient)
        const { token, ...userData } = res.data;
        localStorage.setItem(STORAGE_TOKEN_KEY, token);
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(userData));
        setUser(userData);
        setPendingUser(null);
      } else {
        // Pending approval (Driver, Hospital Staff, Dispatcher)
        setPendingUser(res.data);
      }
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Registration failed');
    }
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
    setUser(null);
    setPendingUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        pendingUser,
        login,
        register,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
