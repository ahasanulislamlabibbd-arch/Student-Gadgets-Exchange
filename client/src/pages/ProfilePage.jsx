import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Edit3,
  Heart,
  Lock,
  MailCheck,
  RefreshCw,
  Repeat,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Upload,
  UserCheck
} from 'lucide-react';
import api, { formatPrice, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import GadgetCard from '../components/GadgetCard';

export default function ProfilePage() {
  const { user, setUser, refreshBadges } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState(searchParams.get('tab') || 'listings');
  const [myListings, setMyListings] = useState([]);
  const [transactions, setTransactions] = useState({ purchases: [], sales: [] });
  const [exchanges, setExchanges] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    university: user?.university || '',
    department: user?.department || '',
    phone: user?.phone || '',
    bio: user?.bio || ''
  });
  const [avatarFile, setAvatarFile] = useState(null);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    const urlTab = searchParams.get('tab');
    if (urlTab) setTab(urlTab);
  }, [searchParams]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [listRes, txRes, exRes, wishRes] = await Promise.all([
        api.get('/gadgets/my-listings'),
        api.get('/transactions'),
        api.get('/exchanges'),
        api.get('/wishlist')
      ]);
      setMyListings(listRes.data.gadgets || []);
      setTransactions(txRes.data);
      setExchanges(exRes.data.requests || []);
      setWishlist(wishRes.data.items || []);
    } catch {
      // Handled cleanly
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const changeTab = (next) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const handleDeleteGadget = async (id) => {
    try {
      await api.delete(`/gadgets/${id}`);
      showToast('Listing deleted.', 'success');
      setMyListings((prev) => prev.filter((g) => g._id !== id));
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed.', 'error');
    }
  };

  const handleRenewGadget = async (id) => {
    try {
      const res = await api.patch(`/gadgets/${id}/renew`);
      showToast(res.data.message, 'success');
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Renew failed.', 'error');
    }
  };

  const handleRequestVerification = async () => {
    try {
      const res = await api.post('/auth/request-verification');
      if (res.data.token) localStorage.setItem('cgh_token', res.data.token);
      setUser(res.data.user);
      showToast(res.data.message, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Request failed.', 'error');
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(profileForm).forEach(([k, v]) => fd.append(k, v));
      if (avatarFile) fd.append('profilePicture', avatarFile);
      const res = await api.put('/auth/profile', fd);
      if (res.data.token) localStorage.setItem('cgh_token', res.data.token);
      setUser(res.data.user);
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed.', 'error');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/auth/change-password', pwForm);
      if (res.data.token) localStorage.setItem('cgh_token', res.data.token);
      showToast(res.data.message, 'success');
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Password update failed.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Profile Header */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <img
              src={
                user?.profilePicture
                  ? resolveMediaUrl(user.profilePicture)
                  : `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(user?.fullName || 'Student')}`
              }
              alt={user?.fullName}
              className="h-20 w-20 rounded-2xl object-cover bg-slate-100 ring-4 ring-electric-500/15"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">
                  {user?.fullName}
                </h1>
                {user?.isVerifiedStudent ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" /> Verified Student
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-600">
                    {user?.verificationRequested ? 'Verification Pending' : 'Unverified Student'}
                  </span>
                )}
                {user?.isEmailVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-electric-500/10 px-2.5 py-1 text-xs font-semibold text-electric-600 dark:text-electric-400">
                    <MailCheck className="h-3.5 w-3.5" /> Email Verified
                  </span>
                ) : (
                  <Link
                    to="/verify-email"
                    className="rounded-full bg-rose-500/10 px-2.5 py-1 text-xs font-bold text-rose-600 hover:underline"
                  >
                    Verify Email
                  </Link>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {user?.department} • {user?.university} • ID: {user?.studentId}
              </p>
              {user?.bio && <p className="mt-2 text-xs text-slate-500 max-w-xl">{user.bio}</p>}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {!user?.isVerifiedStudent && !user?.verificationRequested && (
              <button onClick={handleRequestVerification} className="btn-secondary text-xs">
                <UserCheck className="h-4 w-4 text-emerald-500" />
                Request Student Badge
              </button>
            )}
            <Link to="/add-gadget" className="btn-primary text-xs">
              + Post Gadget
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { key: 'listings', label: `My Listings (${myListings.length})` },
          { key: 'purchases', label: `My Purchases (${transactions.purchases.length})` },
          { key: 'exchanges', label: `My Exchanges (${exchanges.length})` },
          { key: 'wishlist', label: `Wishlist (${wishlist.length})` },
          { key: 'edit', label: 'Edit Profile' },
          { key: 'password', label: 'Change Password' }
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => changeTab(t.key)}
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

      {/* Tab Content */}
      {tab === 'listings' && (
        <div className="space-y-4">
          {loading ? (
            <div className="h-40 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ) : myListings.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center">
              <p className="font-bold">You haven&apos;t listed any gadgets yet.</p>
              <Link to="/add-gadget" className="btn-primary mt-4">
                Publish Your First Gadget
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {myListings.map((g) => (
                <div
                  key={g._id}
                  className="flex gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm"
                >
                  <img
                    src={resolveMediaUrl(g.images?.[0])}
                    alt={g.title}
                    className="h-24 w-28 shrink-0 rounded-xl object-cover bg-slate-100"
                  />
                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-lg bg-electric-500/10 px-2 py-0.5 text-[11px] font-bold uppercase text-electric-600">
                          {g.status}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Approval: {g.approvalStatus}
                        </span>
                      </div>
                      <Link
                        to={`/gadgets/${g._id}`}
                        className="mt-1 block truncate font-bold hover:text-electric-500"
                      >
                        {g.title}
                      </Link>
                      <p className="text-sm font-extrabold text-navy-900 dark:text-white">
                        {formatPrice(g.price, g.listingType)}
                      </p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link to={`/edit-gadget/${g._id}`} className="btn-secondary px-2.5 py-1 text-xs">
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </Link>
                      <button
                        onClick={() => handleRenewGadget(g._id)}
                        className="btn-secondary px-2.5 py-1 text-xs"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Renew
                      </button>
                      <button
                        onClick={() => handleDeleteGadget(g._id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'purchases' && (
        <div className="space-y-4">
          {transactions.purchases.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-slate-400" />
              <p className="mt-2 font-bold">No purchases or claimed donations yet.</p>
            </div>
          ) : (
            transactions.purchases.map((tx) => (
              <div
                key={tx._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <div>
                  <span className="rounded-lg bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold uppercase text-emerald-600">
                    {tx.type} • {tx.status}
                  </span>
                  <h3 className="mt-1.5 font-bold">{tx.gadget?.title || 'Gadget'}</h3>
                  <p className="text-xs text-slate-500">
                    Seller: {tx.seller?.fullName} • Meetup: {tx.meetingLocation}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-extrabold text-electric-600">${tx.amount}</p>
                  <p className="text-xs text-slate-400">{new Date(tx.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'exchanges' && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">Recent Exchange Activity</h3>
            <Link to="/exchanges" className="btn-primary text-xs">
              <Repeat className="h-4 w-4" /> Open Exchange Manager
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {exchanges.length === 0 ? (
              <p className="text-sm text-slate-500">No exchange requests yet.</p>
            ) : (
              exchanges.map((ex) => (
                <div key={ex._id} className="flex items-center justify-between rounded-2xl border border-slate-100 dark:border-slate-800 p-4 text-sm">
                  <div>
                    <p className="font-bold">
                      {ex.offeredGadget?.title} ⇄ {ex.requestedGadget?.title}
                    </p>
                    <p className="text-xs text-slate-500">{ex.message}</p>
                  </div>
                  <span className="rounded-full bg-electric-500/10 px-3 py-1 text-xs font-bold text-electric-600">
                    {ex.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'wishlist' && (
        <div>
          {wishlist.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center">
              <Heart className="mx-auto h-10 w-10 text-slate-400" />
              <p className="mt-2 font-bold">Your wishlist is empty.</p>
              <Link to="/marketplace" className="btn-primary mt-4">
                Explore Marketplace
              </Link>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {wishlist.map((g) => (
                <GadgetCard key={g._id} gadget={g} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'edit' && (
        <form
          onSubmit={handleUpdateProfile}
          className="max-w-2xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-4"
        >
          <h2 className="text-lg font-extrabold">Edit Profile Information</h2>
          <div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-4 py-2 text-xs font-bold hover:bg-slate-200 transition">
              <Upload className="h-4 w-4 text-electric-500" /> Change Avatar
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
            {avatarFile && <span className="ml-3 text-xs text-emerald-600">{avatarFile.name}</span>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Full Name</label>
              <input
                value={profileForm.fullName}
                onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">University</label>
              <input
                value={profileForm.university}
                onChange={(e) => setProfileForm((p) => ({ ...p, university: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Department</label>
              <input
                value={profileForm.department}
                onChange={(e) => setProfileForm((p) => ({ ...p, department: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Phone</label>
              <input
                value={profileForm.phone}
                onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Campus Bio</label>
            <textarea
              rows={3}
              value={profileForm.bio}
              onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-primary">
            Save Profile Changes
          </button>
        </form>
      )}

      {tab === 'password' && (
        <form
          onSubmit={handleChangePassword}
          className="max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-electric-500" />
            <h2 className="text-lg font-extrabold">Change Password</h2>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Current Password</label>
            <input
              type="password"
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-primary w-full">
            Update Password
          </button>
        </form>
      )}
    </div>
  );
}
