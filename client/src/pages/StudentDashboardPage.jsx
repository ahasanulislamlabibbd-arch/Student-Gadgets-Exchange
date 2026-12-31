import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Clock,
  Heart,
  Layers,
  PackageCheck,
  PlusCircle,
  RefreshCw,
  Repeat,
  ShoppingBag,
  Tag
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const PIE_COLORS = ['#2563EB', '#7C3AED', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899'];

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      const res = await api.get('/dashboard/student');
      setData(res.data);
    } catch {
      showToast('Failed to load dashboard statistics.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleRenew = async (gadgetId) => {
    try {
      const res = await api.patch(`/gadgets/${gadgetId}/renew`);
      showToast(res.data.message, 'success');
      loadDashboard();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to renew listing.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const charts = data?.charts || { categoryChart: [], statusBreakdown: [], activitySeries: [] };

  const cards = [
    { label: 'Total Listings', value: stats.totalListings || 0, icon: Layers, color: 'text-electric-500 bg-electric-500/10' },
    { label: 'Active Listings', value: stats.activeListings || 0, icon: Tag, color: 'text-emerald-500 bg-emerald-500/10' },
    { label: 'Sold / Completed', value: stats.soldGadgets || 0, icon: ShoppingBag, color: 'text-royal-500 bg-royal-500/10' },
    { label: 'Exchange Requests', value: stats.exchangeRequests || 0, icon: Repeat, color: 'text-sky-500 bg-sky-500/10' },
    { label: 'Pending Requests', value: stats.pendingRequests || 0, icon: Clock, color: 'text-amber-500 bg-amber-500/10' },
    { label: 'Wishlist Items', value: stats.wishlistItems || 0, icon: Heart, color: 'text-rose-500 bg-rose-500/10' }
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      {data?.demoMode && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>Preview Demo Mode:</strong> Viewing sample student dashboard data. Add <code className="font-mono font-bold">MONGO_URI</code> in Vercel Environment Variables to enable live listings and account registration.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-navy-900 dark:text-white">
            Welcome, {user?.fullName?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track your listings, exchange offers, wishlist items, and campus activity.
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/exchanges" className="btn-secondary">
            <Repeat className="h-4 w-4 text-royal-500" /> Manage Exchanges
          </Link>
          <Link to="/add-gadget" className="btn-primary">
            <PlusCircle className="h-4 w-4" /> List New Gadget
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm"
          >
            <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${card.color}`}>
              <card.icon className="h-5 w-5" />
            </div>
            <p className="mt-4 text-2xl font-extrabold text-navy-900 dark:text-white">{card.value}</p>
            <p className="text-xs font-semibold text-slate-500">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <h2 className="text-base font-extrabold text-navy-900 dark:text-white">
            Listing Views &amp; Campus Activity
          </h2>
          <p className="text-xs text-slate-500">Monthly engagement across your posted gadgets</p>
          <div className="mt-5 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.activitySeries}>
                <defs>
                  <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="views"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fill="url(#viewsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <h2 className="text-base font-extrabold text-navy-900 dark:text-white">
            Listings by Category
          </h2>
          <p className="text-xs text-slate-500">Distribution of your posted gadgets</p>
          <div className="mt-5 h-72">
            {charts.categoryChart.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Publish a gadget to see category analytics.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.categoryChart}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={4}
                  >
                    {charts.categoryChart.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Status Bar Chart + Recent Activities */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <h2 className="text-base font-extrabold text-navy-900 dark:text-white">
            Listing Status Breakdown
          </h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.statusBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis dataKey="name" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#7C3AED" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-base font-extrabold text-navy-900 dark:text-white">
              <Activity className="h-4 w-4 text-electric-500" />
              Recent Activities
            </h2>
            <span className="text-xs font-semibold text-emerald-600">
              Total Sales: ${stats.totalRevenue || 0}
            </span>
          </div>
          <div className="mt-4 space-y-3 max-h-64 overflow-y-auto pr-1">
            {(data?.recentActivities || []).length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-400">No recent activities yet.</p>
            ) : (
              data.recentActivities.map((act) => (
                <Link
                  key={act._id}
                  to={act.link || '/dashboard'}
                  className="block rounded-2xl border border-slate-100 dark:border-slate-800 p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{act.title}</p>
                    <span className="text-[11px] text-slate-400">
                      {new Date(act.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{act.message}</p>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Listing Expiry Management */}
      {data?.expiringListings?.length > 0 && (
        <div className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-6">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <PackageCheck className="h-5 w-5" />
            <h3 className="text-base font-extrabold">Listings Expiring Soon</h3>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.expiringListings.map((g) => (
              <div
                key={g._id}
                className="flex items-center justify-between rounded-2xl border border-amber-500/20 bg-white dark:bg-slate-900 p-4"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate text-sm font-bold">{g.title}</p>
                  <p className="text-xs text-slate-500">
                    Expires {new Date(g.expiresAt).toLocaleDateString()}
                  </p>
                </div>
                <button onClick={() => handleRenew(g._id)} className="btn-secondary text-xs py-1.5 px-3">
                  <RefreshCw className="h-3.5 w-3.5" /> Renew
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
