import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Eye,
  Flag,
  Gift,
  Heart,
  MapPin,
  MessageSquare,
  Repeat,
  Scale,
  ShieldCheck,
  ShoppingBag,
  X
} from 'lucide-react';
import api, { formatPrice, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import { useToast } from '../context/ToastContext';
import GadgetCard from '../components/GadgetCard';

export default function GadgetDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, wishlistIds, toggleWishlist, refreshBadges } = useAuth();
  const { compareItems, toggleCompare, recordViewed } = useCompare();
  const { showToast } = useToast();

  const [gadget, setGadget] = useState(null);
  const [related, setRelated] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);

  // Modals
  const [buyOpen, setBuyOpen] = useState(false);
  const [meetingLocation, setMeetingLocation] = useState('University Student Center');
  const [buyNotes, setBuyNotes] = useState('');
  const [submittingBuy, setSubmittingBuy] = useState(false);

  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [myListings, setMyListings] = useState([]);
  const [offeredGadgetId, setOfferedGadgetId] = useState('');
  const [exchangeMessage, setExchangeMessage] = useState('');
  const [submittingExchange, setSubmittingExchange] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Scam / Suspicious');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setActiveImage(0);
      try {
        const res = await api.get(`/gadgets/${id}`);
        if (!active) return;
        setGadget(res.data.gadget);
        setRelated(res.data.related || []);
        recordViewed(res.data.gadget);
      } catch (err) {
        if (active) {
          showToast(err.response?.data?.message || 'Gadget not found.', 'error');
          navigate('/marketplace');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const requireAuth = () => {
    if (!user) {
      showToast('Please sign in to continue.', 'info');
      navigate('/login', { state: { from: `/gadgets/${id}` } });
      return false;
    }
    return true;
  };

  const handleWishlist = async () => {
    if (!requireAuth()) return;
    try {
      const res = await toggleWishlist(gadget._id);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update wishlist.', 'error');
    }
  };

  const handleContactSeller = async () => {
    if (!requireAuth()) return;
    try {
      const res = await api.post('/messages/conversations', {
        recipientId: gadget.seller._id,
        gadgetId: gadget._id
      });
      navigate(`/messages?conversationId=${res.data.conversation._id}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not open conversation.', 'error');
    }
  };

  const openExchangeModal = async () => {
    if (!requireAuth()) return;
    try {
      const res = await api.get('/gadgets/my-listings');
      const availableOwn = (res.data.gadgets || []).filter(
        (g) => g.status === 'available' && g._id !== gadget._id
      );
      setMyListings(availableOwn);
      setOfferedGadgetId(availableOwn[0]?._id || '');
      setExchangeOpen(true);
    } catch {
      showToast('Could not load your gadgets for exchange.', 'error');
    }
  };

  const handleSendExchange = async (e) => {
    e.preventDefault();
    if (!offeredGadgetId) {
      showToast('Please select one of your available gadgets to offer.', 'error');
      return;
    }
    setSubmittingExchange(true);
    try {
      await api.post('/exchanges', {
        requestedGadgetId: gadget._id,
        offeredGadgetId,
        message: exchangeMessage
      });
      showToast('Exchange request sent to seller!', 'success');
      setExchangeOpen(false);
      setExchangeMessage('');
      refreshBadges();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send exchange request.', 'error');
    } finally {
      setSubmittingExchange(false);
    }
  };

  const handleBuy = async (e) => {
    e.preventDefault();
    setSubmittingBuy(true);
    try {
      const res = await api.post(`/transactions/buy/${gadget._id}`, {
        meetingLocation,
        notes: buyNotes
      });
      setGadget((prev) => ({ ...prev, status: res.data.gadget.status }));
      setBuyOpen(false);
      showToast(res.data.message, 'success');
      refreshBadges();
    } catch (err) {
      showToast(err.response?.data?.message || 'Transaction failed.', 'error');
    } finally {
      setSubmittingBuy(false);
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/reports', {
        gadgetId: gadget._id,
        reason: reportReason,
        details: reportDetails
      });
      showToast(res.data.message, 'success');
      setReportOpen(false);
      setReportDetails('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not submit report.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (!gadget) return null;

  const isOwner = user && String(user._id) === String(gadget.seller?._id);
  const isWishlisted = wishlistIds.includes(String(gadget._id));
  const isCompared = compareItems.some((c) => c._id === gadget._id);
  const isDonation = gadget.listingType === 'donate' || gadget.price === 0;
  const images = gadget.images?.length ? gadget.images : ['/assets/gadgets/default-gadget.svg'];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/marketplace"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-electric-600 transition"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Marketplace
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-sm">
            <img
              src={resolveMediaUrl(images[activeImage])}
              alt={gadget.title}
              className="h-full w-full object-cover"
            />
            {gadget.status !== 'available' && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm">
                <span className="rounded-2xl bg-white px-6 py-2.5 text-lg font-extrabold uppercase tracking-wider text-navy-900">
                  {gadget.status}
                </span>
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  onClick={() => setActiveImage(idx)}
                  className={`h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    activeImage === idx
                      ? 'border-electric-500 shadow-glow'
                      : 'border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={resolveMediaUrl(img)} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Description */}
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-navy-900 dark:text-white">Description &amp; Details</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {gadget.description}
            </p>

            {gadget.exchangeAvailable && gadget.exchangePreference && (
              <div className="mt-5 rounded-2xl border border-royal-500/20 bg-royal-500/5 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-royal-600 dark:text-royal-400">
                  Preferred Exchange Items
                </p>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                  {gadget.exchangePreference}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Pricing, Actions, Seller Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-xl bg-electric-500/10 px-3 py-1 text-xs font-bold text-electric-600 dark:text-electric-400">
                {gadget.categoryName}
              </span>
              <span className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Condition: {gadget.condition}
              </span>
              {gadget.exchangeAvailable && (
                <span className="inline-flex items-center gap-1 rounded-xl bg-royal-500/10 px-3 py-1 text-xs font-bold text-royal-600 dark:text-royal-400">
                  <Repeat className="h-3.5 w-3.5" /> Exchange Open
                </span>
              )}
            </div>

            <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
              {gadget.title}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-electric-600 dark:text-electric-400">
                {formatPrice(gadget.price, gadget.listingType)}
              </span>
              {gadget.originalPrice > gadget.price && gadget.price > 0 && (
                <span className="text-base text-slate-400 line-through">
                  ${gadget.originalPrice}
                </span>
              )}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 text-xs">
              <div>
                <span className="text-slate-400">Brand</span>
                <p className="mt-0.5 font-bold text-slate-800 dark:text-white">{gadget.brand}</p>
              </div>
              <div>
                <span className="text-slate-400">Model</span>
                <p className="mt-0.5 font-bold text-slate-800 dark:text-white">{gadget.model}</p>
              </div>
              <div>
                <span className="text-slate-400">University</span>
                <p className="mt-0.5 font-bold text-slate-800 dark:text-white">{gadget.university}</p>
              </div>
              <div>
                <span className="text-slate-400">Listing Views</span>
                <p className="mt-0.5 inline-flex items-center gap-1 font-bold text-slate-800 dark:text-white">
                  <Eye className="h-3.5 w-3.5 text-electric-500" /> {gadget.views}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 space-y-3">
              {isOwner ? (
                <div className="flex gap-3">
                  <Link to={`/edit-gadget/${gadget._id}`} className="btn-primary flex-1 py-3">
                    Edit My Listing
                  </Link>
                </div>
              ) : (
                <>
                  {gadget.status === 'available' && (
                    <button
                      onClick={() => {
                        if (requireAuth()) setBuyOpen(true);
                      }}
                      className="btn-primary w-full py-3.5 text-base"
                    >
                      {isDonation ? (
                        <>
                          <Gift className="h-5 w-5" /> Claim Free Donation
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="h-5 w-5" /> Buy Now (${gadget.price})
                        </>
                      )}
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    {gadget.exchangeAvailable && gadget.status === 'available' && (
                      <button
                        onClick={openExchangeModal}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-royal-500/40 bg-royal-500/10 px-4 py-2.5 text-sm font-bold text-royal-600 dark:text-royal-400 hover:bg-royal-500/20 transition"
                      >
                        <Repeat className="h-4 w-4" />
                        Exchange Request
                      </button>
                    )}

                    <button
                      onClick={handleContactSeller}
                      className={`btn-secondary ${
                        !gadget.exchangeAvailable || gadget.status !== 'available' ? 'col-span-2' : ''
                      }`}
                    >
                      <MessageSquare className="h-4 w-4 text-electric-500" />
                      Contact Seller
                    </button>
                  </div>
                </>
              )}

              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  onClick={handleWishlist}
                  className={`btn-secondary text-xs py-2 ${
                    isWishlisted ? 'border-rose-500/50 text-rose-500 bg-rose-500/5' : ''
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
                  {isWishlisted ? 'Saved' : 'Wishlist'}
                </button>
                <button
                  onClick={() => {
                    toggleCompare(gadget);
                    showToast(isCompared ? 'Removed from comparison.' : 'Added to comparison.', 'info');
                  }}
                  className={`btn-secondary text-xs py-2 ${
                    isCompared ? 'border-electric-500 text-electric-600 bg-electric-500/5' : ''
                  }`}
                >
                  <Scale className="h-4 w-4" />
                  Compare
                </button>
                {!isOwner && (
                  <button
                    onClick={() => {
                      if (requireAuth()) setReportOpen(true);
                    }}
                    className="btn-secondary text-xs py-2 text-slate-500 hover:text-rose-500"
                  >
                    <Flag className="h-4 w-4" />
                    Report
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Seller Card */}
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Seller Information</p>
            <div className="mt-4 flex items-center gap-4">
              <img
                src={
                  gadget.seller?.profilePicture
                    ? resolveMediaUrl(gadget.seller.profilePicture)
                    : `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(gadget.seller?.fullName || 'Student')}`
                }
                alt={gadget.seller?.fullName}
                className="h-14 w-14 rounded-2xl object-cover bg-slate-100"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-900 dark:text-white">{gadget.seller?.fullName}</h3>
                  {gadget.seller?.isVerifiedStudent && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="h-3 w-3" /> Verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {gadget.seller?.department} • {gadget.seller?.university}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4 text-xs text-slate-600 dark:text-slate-400">
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-electric-500" />
                Meetup: {gadget.contactInfo}
              </p>
              <p className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-royal-500" />
                Expires: {new Date(gadget.expiresAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Related Gadgets */}
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-extrabold text-navy-900 dark:text-white">Related Gadgets</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <GadgetCard key={item._id} gadget={item} />
            ))}
          </div>
        </section>
      )}

      {/* Buy / Claim Modal */}
      {buyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">
                {isDonation ? 'Claim Campus Donation' : 'Confirm Gadget Purchase'}
              </h3>
              <button onClick={() => setBuyOpen(false)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleBuy} className="mt-4 space-y-4">
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-4 text-sm">
                <p className="font-bold">{gadget.title}</p>
                <p className="mt-1 font-extrabold text-electric-600">
                  {formatPrice(gadget.price, gadget.listingType)}
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                  Preferred Campus Meetup Spot
                </label>
                <input
                  required
                  value={meetingLocation}
                  onChange={(e) => setMeetingLocation(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                  Note to Seller (optional)
                </label>
                <textarea
                  rows={3}
                  value={buyNotes}
                  onChange={(e) => setBuyNotes(e.target.value)}
                  placeholder="Preferred time to meet on campus..."
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={submittingBuy} className="btn-primary w-full py-3">
                {submittingBuy
                  ? 'Processing...'
                  : isDonation
                    ? 'Confirm Donation Claim'
                    : `Confirm Order ($${gadget.price})`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Exchange Modal */}
      {exchangeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Propose Gadget Exchange</h3>
              <button onClick={() => setExchangeOpen(false)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            {myListings.length === 0 ? (
              <div className="mt-5 rounded-2xl bg-slate-50 dark:bg-slate-800 p-6 text-center">
                <p className="text-sm font-semibold">
                  You need at least one active gadget listing to offer in exchange.
                </p>
                <Link to="/add-gadget" className="btn-primary mt-4">
                  List a Gadget First
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSendExchange} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                    Select Your Gadget to Offer
                  </label>
                  <select
                    value={offeredGadgetId}
                    onChange={(e) => setOfferedGadgetId(e.target.value)}
                    className="input-field"
                  >
                    {myListings.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.title} ({item.condition} • {formatPrice(item.price, item.listingType)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                    Exchange Message
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={exchangeMessage}
                    onChange={(e) => setExchangeMessage(e.target.value)}
                    placeholder="Describe your gadget's condition, accessories included, and propose a meetup spot..."
                    className="input-field"
                  />
                </div>
                <button type="submit" disabled={submittingExchange} className="btn-primary w-full py-3">
                  {submittingExchange ? 'Sending Request...' : 'Send Exchange Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-rose-600">Report Suspicious Listing</h3>
              <button onClick={() => setReportOpen(false)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleReport} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="input-field"
                >
                  <option>Scam / Suspicious</option>
                  <option>Counterfeit</option>
                  <option>Wrong Category / Misleading</option>
                  <option>Inappropriate Content</option>
                  <option>Prohibited Item</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Details</label>
                <textarea
                  required
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Tell our campus safety team what seems suspicious..."
                  className="input-field"
                />
              </div>
              <button type="submit" className="btn-primary w-full bg-rose-600 py-3">
                Submit Report
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
