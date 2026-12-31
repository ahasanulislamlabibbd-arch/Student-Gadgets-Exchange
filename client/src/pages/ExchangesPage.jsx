import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightLeft, Check, CheckCircle2, Clock, Repeat, X, XCircle } from 'lucide-react';
import api, { resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const STATUS_BADGES = {
  Pending: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  Accepted: 'bg-electric-500/15 text-electric-600 dark:text-electric-400',
  Rejected: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
  Completed: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  Cancelled: 'bg-slate-500/15 text-slate-600 dark:text-slate-400'
};

export default function ExchangesPage() {
  const { user, refreshBadges } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('incoming');
  const [data, setData] = useState({ requests: [], incoming: [], outgoing: [] });
  const [loading, setLoading] = useState(true);

  const loadExchanges = async () => {
    try {
      const res = await api.get('/exchanges');
      setData(res.data);
    } catch {
      showToast('Failed to load exchange requests.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExchanges();
  }, []);

  const updateStatus = async (exchangeId, status) => {
    try {
      const res = await api.patch(`/exchanges/${exchangeId}/status`, { status });
      showToast(res.data.message, 'success');
      await loadExchanges();
      refreshBadges();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update exchange status.', 'error');
    }
  };

  const activeList =
    tab === 'incoming' ? data.incoming : tab === 'outgoing' ? data.outgoing : data.requests;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-navy-900 dark:text-white">
            Exchange Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track incoming offers, outgoing swap proposals, and completed campus exchanges.
          </p>
        </div>
        <Link to="/marketplace?exchangeAvailable=true" className="btn-primary">
          <Repeat className="h-4 w-4" /> Browse Exchangeable Gear
        </Link>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { key: 'incoming', label: `Incoming Offers (${data.incoming.length})` },
          { key: 'outgoing', label: `Sent Requests (${data.outgoing.length})` },
          { key: 'history', label: `All History (${data.requests.length})` }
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

      {/* List */}
      <div className="mt-6 space-y-5">
        {loading ? (
          <div className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        ) : activeList.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
            <Clock className="mx-auto h-10 w-10 text-slate-400" />
            <p className="mt-3 text-base font-bold">No exchange requests in this view</p>
            <p className="mt-1 text-sm text-slate-500">
              Visit any gadget with &ldquo;Exchange Open&rdquo; to propose a student-to-student swap.
            </p>
          </div>
        ) : (
          activeList.map((ex) => {
            const isOwner = String(ex.owner?._id) === String(user?._id);
            const isRequester = String(ex.requester?._id) === String(user?._id);

            return (
              <div
                key={ex._id}
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                        STATUS_BADGES[ex.status] || STATUS_BADGES.Pending
                      }`}
                    >
                      {ex.status}
                    </span>
                    <span className="text-xs text-slate-500">
                      {isOwner
                        ? `Offer from ${ex.requester?.fullName} (${ex.requester?.university})`
                        : `Sent to ${ex.owner?.fullName} (${ex.owner?.university})`}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(ex.createdAt).toLocaleString()}
                  </span>
                </div>

                {/* Gadgets Side by Side */}
                <div className="mt-5 grid items-center gap-4 md:grid-cols-11">
                  <Link
                    to={`/gadgets/${ex.offeredGadget?._id}`}
                    className="md:col-span-5 flex items-center gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 hover:border-electric-500/40 transition"
                  >
                    <img
                      src={resolveMediaUrl(ex.offeredGadget?.images?.[0])}
                      alt=""
                      className="h-16 w-20 rounded-xl object-cover bg-slate-100"
                    />
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold uppercase text-royal-500">
                        Offered Gadget
                      </span>
                      <p className="truncate font-bold text-slate-900 dark:text-white">
                        {ex.offeredGadget?.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {ex.offeredGadget?.condition} • ${ex.offeredGadget?.price}
                      </p>
                    </div>
                  </Link>

                  <div className="md:col-span-1 flex justify-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-electric-500/10 text-electric-500">
                      <ArrowRightLeft className="h-5 w-5" />
                    </div>
                  </div>

                  <Link
                    to={`/gadgets/${ex.requestedGadget?._id}`}
                    className="md:col-span-5 flex items-center gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 hover:border-electric-500/40 transition"
                  >
                    <img
                      src={resolveMediaUrl(ex.requestedGadget?.images?.[0])}
                      alt=""
                      className="h-16 w-20 rounded-xl object-cover bg-slate-100"
                    />
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold uppercase text-electric-500">
                        Requested Gadget
                      </span>
                      <p className="truncate font-bold text-slate-900 dark:text-white">
                        {ex.requestedGadget?.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {ex.requestedGadget?.condition} • ${ex.requestedGadget?.price}
                      </p>
                    </div>
                  </Link>
                </div>

                {/* Message & Response */}
                <div className="mt-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 text-sm">
                  <p className="text-slate-700 dark:text-slate-200">
                    <strong className="font-bold">Exchange Note:</strong> {ex.message}
                  </p>
                  {ex.responseNote && (
                    <p className="mt-2 text-xs text-slate-500">
                      <strong>Response:</strong> {ex.responseNote}
                    </p>
                  )}
                </div>

                {/* Action Controls */}
                <div className="mt-4 flex flex-wrap justify-end gap-2.5">
                  {isOwner && ex.status === 'Pending' && (
                    <>
                      <button
                        onClick={() => updateStatus(ex._id, 'Rejected')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-500/20 transition"
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </button>
                      <button
                        onClick={() => updateStatus(ex._id, 'Accepted')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition"
                      >
                        <Check className="h-4 w-4" /> Accept Exchange
                      </button>
                    </>
                  )}

                  {ex.status === 'Accepted' && (
                    <button
                      onClick={() => updateStatus(ex._id, 'Completed')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-electric-500 to-royal-500 px-4 py-2 text-xs font-bold text-white hover:brightness-110 transition"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Mark Completed
                    </button>
                  )}

                  {isRequester && ['Pending', 'Accepted'].includes(ex.status) && (
                    <button
                      onClick={() => updateStatus(ex._id, 'Cancelled')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                      <X className="h-4 w-4" /> Cancel Request
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
