import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Cpu,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PlusCircle,
  Repeat,
  Search,
  ShieldCheck,
  Sun,
  User,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api, { resolveMediaUrl } from '../services/api';

export default function Navbar() {
  const { user, logout, wishlistIds, unreadNotifications, unreadMessages, refreshBadges } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const openNotifications = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && user) {
      try {
        const res = await api.get('/notifications');
        setNotifications(res.data.notifications || []);
      } catch {
        // Ignore
      }
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      refreshBadges();
    } catch {
      // Ignore
    }
  };

  const handleNotificationClick = async (notif) => {
    try {
      if (!notif.isRead) {
        await api.patch(`/notifications/${notif._id}/read`);
        refreshBadges();
      }
    } catch {
      // Ignore
    }
    setNotifOpen(false);
    if (notif.link) navigate(notif.link);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/marketplace?search=${encodeURIComponent(q)}` : '/marketplace');
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-xl text-sm font-semibold transition ${
      isActive
        ? 'bg-electric-500/10 text-electric-600 dark:text-electric-400'
        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-navy-900 via-electric-500 to-royal-500 text-white shadow-glow">
            <Cpu className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-navy-900 dark:text-white">
              Campus Gadget Hub
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:block">
              Trusted Student Tech Exchange
            </span>
          </div>
        </Link>

        {/* Quick Search (Desktop) */}
        <form onSubmit={handleSearch} className="hidden flex-1 max-w-md lg:flex">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search MacBooks, iPads, Sony headphones..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 py-2 pl-10 pr-4 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-electric-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
            />
          </div>
        </form>

        {/* Primary Links */}
        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/marketplace" className={navLinkClass}>
            Marketplace
          </NavLink>
          {user && (
            <>
              <NavLink to="/exchanges" className={navLinkClass}>
                Exchanges
              </NavLink>
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
              {user.role === 'admin' && (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin
                </NavLink>
              )}
            </>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            {darkMode ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5" />}
          </button>

          {user ? (
            <>
              <Link
                to="/add-gadget"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-navy-900 via-electric-500 to-royal-500 px-3.5 py-2 text-xs font-semibold text-white shadow-glow hover:brightness-110 transition"
              >
                <PlusCircle className="h-4 w-4" />
                List Gadget
              </Link>

              <Link
                to="/profile?tab=wishlist"
                title="Wishlist"
                className="relative rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <Heart className="h-5 w-5" />
                {wishlistIds.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-royal-500 px-1 text-[10px] font-bold text-white">
                    {wishlistIds.length}
                  </span>
                )}
              </Link>

              <Link
                to="/messages"
                title="Messages"
                className="relative rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <MessageSquare className="h-5 w-5" />
                {unreadMessages > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-electric-500 px-1 text-[10px] font-bold text-white">
                    {unreadMessages}
                  </span>
                )}
              </Link>

              {/* Notification Center */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={openNotifications}
                  title="Notifications"
                  className="relative rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <Bell className="h-5 w-5" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {unreadNotifications}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-4 py-3">
                      <span className="text-sm font-bold">Notifications</span>
                      <button
                        onClick={markAllRead}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-electric-600 dark:text-electric-400 hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-center text-sm text-slate-500">No notifications yet.</p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n._id}
                            onClick={() => handleNotificationClick(n)}
                            className={`w-full px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                              !n.isRead ? 'bg-electric-500/5' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900 dark:text-white">
                                {n.title}
                              </span>
                              {!n.isRead && <span className="h-2 w-2 rounded-full bg-electric-500" />}
                            </div>
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                              {n.message}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Menu */}
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-1 pr-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  <img
                    src={
                      user.profilePicture
                        ? resolveMediaUrl(user.profilePicture)
                        : `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(user.fullName)}`
                    }
                    alt={user.fullName}
                    className="h-7 w-7 rounded-lg object-cover bg-slate-100"
                  />
                  <span className="hidden max-w-[110px] truncate text-xs font-semibold lg:block">
                    {user.fullName}
                  </span>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 shadow-xl">
                    <div className="border-b border-slate-100 dark:border-slate-800 px-3 py-2.5">
                      <p className="text-sm font-bold truncate">{user.fullName}</p>
                      <p className="text-xs text-slate-500 truncate">{user.university}</p>
                      {user.isVerifiedStudent && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <ShieldCheck className="h-3 w-3" /> Verified Student
                        </span>
                      )}
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <Link
                        to="/dashboard"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <LayoutDashboard className="h-4 w-4 text-electric-500" />
                        Student Dashboard
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <User className="h-4 w-4 text-royal-500" />
                        My Profile & Listings
                      </Link>
                      <Link
                        to="/exchanges"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Repeat className="h-4 w-4 text-emerald-500" />
                        Exchanges
                      </Link>
                      {user.role === 'admin' && (
                        <Link
                          to="/admin"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-royal-600 dark:text-royal-400 hover:bg-royal-500/10"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          Admin Panel
                        </Link>
                      )}
                      {!user.isEmailVerified && (
                        <Link
                          to="/verify-email"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-amber-600 hover:bg-amber-500/10"
                        >
                          Verify University Email
                        </Link>
                      )}
                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          logout();
                          navigate('/');
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-600 hover:bg-rose-500/10"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn-secondary px-4 py-2 text-xs">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary px-4 py-2 text-xs">
                Join Campus Hub
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 md:hidden space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search campus gadgets..."
              className="input-field pl-10"
            />
          </form>
          <div className="flex flex-col gap-1">
            <Link to="/marketplace" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">
              Marketplace
            </Link>
            {user ? (
              <>
                <Link to="/add-gadget" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-electric-600 hover:bg-slate-100 dark:hover:bg-slate-800">
                  + List a Gadget
                </Link>
                <Link to="/exchanges" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">
                  Exchange Management
                </Link>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">
                  Student Dashboard
                </Link>
                <Link to="/messages" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">
                  Messages
                </Link>
                <Link to="/profile" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">
                  My Profile
                </Link>
                {user.role === 'admin' && (
                  <Link to="/admin" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-royal-600 hover:bg-slate-100 dark:hover:bg-slate-800">
                    Admin Dashboard
                  </Link>
                )}
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary flex-1">
                  Sign In
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary flex-1">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
