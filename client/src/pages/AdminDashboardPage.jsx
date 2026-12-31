import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  FolderPlus,
  Layers,
  Repeat,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Users,
  XCircle
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const COLORS = ['#2563EB', '#7C3AED', '#10B981', '#F59E0B', '#EF4444'];

export default function AdminDashboardPage() {
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [students, setStudents] = useState([]);
  const [gadgets, setGadgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const [studentSearch, setStudentSearch] = useState('');
  const [gadgetFilter, setGadgetFilter] = useState('all');
  const [newCategory, setNewCategory] = useState({ name: '', description: '', icon: 'Cpu' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ovRes, stRes, gdRes, catRes, repRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/students'),
        api.get('/admin/gadgets'),
        api.get('/admin/categories'),
        api.get('/admin/reports')
      ]);
      setOverview(ovRes.data);
      setStudents(stRes.data.students || []);
      setGadgets(gdRes.data.gadgets || []);
      setCategories(catRes.data.categories || []);
      setReports(repRes.data.reports || []);
    } catch {
      showToast('Failed to load admin console data.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const updateStudent = async (id, payload) => {
    try {
      const res = await api.patch(`/admin/students/${id}`, payload);
      showToast(res.data.message, 'success');
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Action failed.', 'error');
    }
  };

  const updateGadget = async (id, payload) => {
    try {
      const res = await api.patch(`/admin/gadgets/${id}`, payload);
      showToast(res.data.message, 'success');
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Action failed.', 'error');
    }
  };

  const deleteGadget = async (id) => {
    try {
      await api.delete(`/gadgets/${id}`);
      showToast('Listing removed.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed.', 'error');
    }
  };

  const createCategory = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/categories', newCategory);
      showToast(res.data.message, 'success');
      setNewCategory({ name: '', description: '', icon: 'Cpu' });
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add category.', 'error');
    }
  };

  const toggleCategory = async (cat) => {
    try {
      await api.put(`/categories/${cat._id}`, { isActive: !cat.isActive });
      showToast('Category updated.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update category.', 'error');
    }
  };

  const handleReport = async (id, payload) => {
    try {
      const res = await api.patch(`/admin/reports/${id}`, payload);
      showToast(res.data.message, 'success');
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update report.', 'error');
    }
  };

  const stats = overview?.stats || {};
  const filteredStudents = students.filter((s) =>
    `${s.fullName} ${s.email} ${s.university} ${s.studentId}`
      .toLowerCase()
      .includes(studentSearch.toLowerCase())
  );
  const filteredGadgets = gadgets.filter((g) =>
    gadgetFilter === 'all' ? true : g.approvalStatus === gadgetFilter
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-royal-500/10 px-3 py-1 text-xs font-bold text-royal-600 dark:text-royal-400">
            <ShieldCheck className="h-3.5 w-3.5" /> Administrator Console
          </span>
          <h1 className="mt-2 text-3xl font-extrabold text-navy-900 dark:text-white">
            Campus Gadget Hub Admin Panel
          </h1>
        </div>
      </div>

      {overview?.demoMode && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>Preview Demo Mode:</strong> Viewing seeded Admin analytics and moderation queues. Add <code className="font-mono font-bold">MONGO_URI</code> in Vercel Environment Variables to persist changes.
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Total Students', value: stats.totalStudents || 0, icon: Users, color: 'text-electric-500 bg-electric-500/10' },
          { label: 'Total Gadgets', value: stats.totalGadgets || 0, icon: Layers, color: 'text-royal-500 bg-royal-500/10' },
          { label: 'Total Transactions', value: stats.totalTransactions || 0, icon: ShoppingBag, color: 'text-emerald-500 bg-emerald-500/10' },
          { label: 'Exchange Requests', value: stats.totalExchanges || 0, icon: Repeat, color: 'text-sky-500 bg-sky-500/10' },
          { label: 'Pending Approvals', value: stats.pendingApprovals || 0, icon: ShieldAlert, color: 'text-amber-500 bg-amber-500/10' }
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm"
          >
            <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${kpi.color}`}>
              <kpi.icon className="h-5 w-5" />
            </div>
            <p className="mt-3 text-2xl font-extrabold text-navy-900 dark:text-white">{kpi.value}</p>
            <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { key: 'overview', label: 'Analytics & Reports' },
          { key: 'students', label: `Manage Students (${students.length})` },
          { key: 'gadgets', label: `Manage Listings (${gadgets.length})` },
          { key: 'categories', label: `Categories (${categories.length})` },
          { key: 'reports', label: `Safety Reports (${reports.length})` }
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === t.key
                ? 'bg-navy-900 text-white dark:bg-electric-500'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-72 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
      ) : (
        <>
          {/* Tab 1: Overview & Analytics */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <h2 className="text-base font-extrabold">Gadgets by Category</h2>
                  <div className="mt-4 h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview?.charts?.categoryStats || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                        <XAxis dataKey="name" fontSize={11} stroke="#64748B" />
                        <YAxis fontSize={12} stroke="#64748B" allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#2563EB" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <h2 className="text-base font-extrabold">Exchange Status Breakdown</h2>
                  <div className="mt-4 h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={overview?.charts?.exchangeStats || []}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={88}
                          paddingAngle={4}
                        >
                          {(overview?.charts?.exchangeStats || []).map((_, idx) => (
                            <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <h2 className="text-base font-extrabold">Platform Growth (Students vs Listings)</h2>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={overview?.charts?.growthSeries || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                      <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                      <YAxis stroke="#64748B" fontSize={12} />
                      <Tooltip />
                      <Line type="monotone" dataKey="students" stroke="#2563EB" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="gadgets" stroke="#7C3AED" strokeWidth={2.5} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Students */}
          {tab === 'students' && (
            <div className="space-y-4">
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search students by name, email, student ID, or university..."
                className="input-field max-w-md"
              />
              <div className="overflow-x-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Student</th>
                      <th className="px-5 py-3.5">University / ID</th>
                      <th className="px-5 py-3.5">Verification</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredStudents.map((st) => (
                      <tr key={st._id}>
                        <td className="px-5 py-4">
                          <p className="font-bold">{st.fullName}</p>
                          <p className="text-xs text-slate-500">{st.email}</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium">{st.university}</p>
                          <p className="text-xs text-slate-500">{st.studentId}</p>
                        </td>
                        <td className="px-5 py-4">
                          {st.isVerifiedStudent ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-600">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                            </span>
                          ) : (
                            <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-600">
                              {st.verificationRequested ? 'Requested' : 'Unverified'}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase ${
                              st.status === 'active'
                                ? 'bg-emerald-500/10 text-emerald-600'
                                : 'bg-rose-500/15 text-rose-600'
                            }`}
                          >
                            {st.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right space-x-2">
                          <button
                            onClick={() =>
                              updateStudent(st._id, { isVerifiedStudent: !st.isVerifiedStudent })
                            }
                            className="btn-secondary px-3 py-1.5 text-xs"
                          >
                            {st.isVerifiedStudent ? 'Revoke Badge' : 'Verify Student'}
                          </button>
                          {st.status === 'active' ? (
                            <button
                              onClick={() => updateStudent(st._id, { status: 'suspended' })}
                              className="inline-flex items-center gap-1 rounded-xl bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-500/20"
                            >
                              <Ban className="h-3.5 w-3.5" /> Suspend
                            </button>
                          ) : (
                            <button
                              onClick={() => updateStudent(st._id, { status: 'active' })}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-600 hover:bg-emerald-500/20"
                            >
                              Activate
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 3: Gadget Listings */}
          {tab === 'gadgets' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                {['all', 'pending', 'approved', 'rejected'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setGadgetFilter(f)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-bold uppercase transition ${
                      gadgetFilter === f
                        ? 'bg-electric-500 text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Gadget</th>
                      <th className="px-5 py-3.5">Seller</th>
                      <th className="px-5 py-3.5">Approval</th>
                      <th className="px-5 py-3.5">Featured</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredGadgets.map((g) => (
                      <tr key={g._id}>
                        <td className="px-5 py-4">
                          <p className="font-bold">{g.title}</p>
                          <p className="text-xs text-slate-500">
                            {g.categoryName} • ${g.price} • {g.status}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-xs">
                          <p className="font-semibold">{g.seller?.fullName}</p>
                          <p className="text-slate-500">{g.university}</p>
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase ${
                              g.approvalStatus === 'approved'
                                ? 'bg-emerald-500/15 text-emerald-600'
                                : g.approvalStatus === 'pending'
                                  ? 'bg-amber-500/15 text-amber-600'
                                  : 'bg-rose-500/15 text-rose-600'
                            }`}
                          >
                            {g.approvalStatus}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <button
                            onClick={() => updateGadget(g._id, { isFeatured: !g.isFeatured })}
                            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold ${
                              g.isFeatured
                                ? 'bg-royal-500 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                            }`}
                          >
                            <Sparkles className="h-3 w-3" />
                            {g.isFeatured ? 'Featured' : 'Feature'}
                          </button>
                        </td>
                        <td className="px-5 py-4 text-right space-x-2">
                          <button
                            onClick={() => updateGadget(g._id, { approvalStatus: 'approved' })}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/10 px-2.5 py-1.5 text-xs font-bold text-emerald-600 hover:bg-emerald-500/20"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            onClick={() => updateGadget(g._id, { approvalStatus: 'rejected' })}
                            className="inline-flex items-center gap-1 rounded-xl bg-amber-500/10 px-2.5 py-1.5 text-xs font-bold text-amber-600 hover:bg-amber-500/20"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                          <button
                            onClick={() => deleteGadget(g._id)}
                            className="inline-flex items-center gap-1 rounded-xl bg-rose-500/10 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 4: Categories */}
          {tab === 'categories' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={createCategory}
                className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 h-fit"
              >
                <div className="flex items-center gap-2 font-extrabold">
                  <FolderPlus className="h-5 w-5 text-electric-500" />
                  Add New Category
                </div>
                <input
                  required
                  placeholder="Category Name"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory((p) => ({ ...p, name: e.target.value }))}
                  className="input-field"
                />
                <input
                  placeholder="Description"
                  value={newCategory.description}
                  onChange={(e) => setNewCategory((p) => ({ ...p, description: e.target.value }))}
                  className="input-field"
                />
                <button type="submit" className="btn-primary w-full">
                  Create Category
                </button>
              </form>

              <div className="lg:col-span-8 space-y-3">
                {categories.map((cat) => (
                  <div
                    key={cat._id}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
                  >
                    <div>
                      <p className="font-bold">{cat.name}</p>
                      <p className="text-xs text-slate-500">{cat.description}</p>
                    </div>
                    <button
                      onClick={() => toggleCategory(cat)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                        cat.isActive
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {cat.isActive ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 5: Reports */}
          {tab === 'reports' && (
            <div className="space-y-4">
              {reports.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center text-slate-500">
                  No reports submitted.
                </div>
              ) : (
                reports.map((rep) => (
                  <div
                    key={rep._id}
                    className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-amber-500" />
                        <span className="font-extrabold">{rep.reason}</span>
                        <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-bold">
                          {rep.status}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400">
                        Reported by {rep.reporter?.fullName}
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                      <strong>Listing:</strong> {rep.gadget?.title || 'Deleted'} •{' '}
                      <strong>Seller:</strong> {rep.reportedUser?.fullName}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">{rep.details}</p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        onClick={() => handleReport(rep._id, { status: 'Dismissed' })}
                        className="btn-secondary text-xs py-1.5"
                      >
                        Dismiss Report
                      </button>
                      <button
                        onClick={() =>
                          handleReport(rep._id, {
                            status: 'Resolved',
                            rejectGadget: true,
                            adminNote: 'Listing rejected after report review.'
                          })
                        }
                        className="rounded-xl bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-500/25"
                      >
                        Resolve &amp; Reject Listing
                      </button>
                      <button
                        onClick={() =>
                          handleReport(rep._id, {
                            status: 'Resolved',
                            rejectGadget: true,
                            suspendUser: true,
                            adminNote: 'Listing removed and seller suspended.'
                          })
                        }
                        className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                      >
                        Reject Listing &amp; Suspend Seller
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
