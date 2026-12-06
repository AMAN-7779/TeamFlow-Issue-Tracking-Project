import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [latestToast, setLatestToast] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('teamflow_token');
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('teamflow_token'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }

    api
      .get('/notifications')
      .then((res) => setNotifications(res.data.notifications || []))
      .catch(() => {});

    const token = localStorage.getItem('teamflow_token');
    const socket = io(import.meta.env.VITE_SOCKET_URL || '/', {
      auth: { token },
    });

    const handleIncoming = (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      setLatestToast(notif);
      setTimeout(() => {
        setLatestToast((curr) => (curr?._id === notif._id ? null : curr));
      }, 5000);
    };

    socket.on('task_assigned', handleIncoming);
    socket.on('task_updated', handleIncoming);

    return () => {
      socket.disconnect();
    };
  }, [user]);

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('teamflow_token', res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  async function register(name, email, password, role) {
    const res = await api.post('/auth/register', { name, email, password, role });
    localStorage.setItem('teamflow_token', res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem('teamflow_token');
    setUser(null);
  }

  async function markNotificationRead(id) {
    await api.patch(`/notifications/${id}/read`);
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, read: true } : n))
    );
  }

  async function markAllNotificationsRead() {
    await api.patch('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        notifications,
        latestToast,
        dismissToast: () => setLatestToast(null),
        login,
        register,
        logout,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
