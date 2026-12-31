import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const fetchBadges = useCallback(async () => {
    const token = localStorage.getItem('cgh_token');
    if (!token) {
      setWishlistIds([]);
      setUnreadNotifications(0);
      setUnreadMessages(0);
      return;
    }
    try {
      const [wishRes, notifRes, msgRes] = await Promise.all([
        api.get('/wishlist'),
        api.get('/notifications'),
        api.get('/messages/conversations')
      ]);
      setWishlistIds(wishRes.data.wishlistIds || []);
      setUnreadNotifications(notifRes.data.unreadCount || 0);
      setUnreadMessages(msgRes.data.totalUnread || 0);
    } catch {
      // Ignore badge refresh errors
    }
  }, []);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('cgh_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      await fetchBadges();
    } catch {
      localStorage.removeItem('cgh_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [fetchBadges]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  useEffect(() => {
    if (!user) return;
    const interval = setInterval(fetchBadges, 20000);
    return () => clearInterval(interval);
  }, [user, fetchBadges]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('cgh_token', res.data.token);
    setUser(res.data.user);
    await fetchBadges();
    return res.data;
  };

  const register = async (formData) => {
    const res = await api.post('/auth/register', formData);
    localStorage.setItem('cgh_token', res.data.token);
    setUser(res.data.user);
    await fetchBadges();
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('cgh_token');
    setUser(null);
    setWishlistIds([]);
    setUnreadNotifications(0);
    setUnreadMessages(0);
  };

  const toggleWishlist = async (gadgetId) => {
    const res = await api.post(`/wishlist/${gadgetId}`);
    setWishlistIds(res.data.wishlistIds || []);
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        register,
        logout,
        loadUser,
        wishlistIds,
        toggleWishlist,
        unreadNotifications,
        unreadMessages,
        refreshBadges: fetchBadges
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
