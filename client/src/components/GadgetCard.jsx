import { Link } from 'react-router-dom';
import { Gift, Heart, MapPin, Repeat, Scale, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import { useToast } from '../context/ToastContext';
import { formatPrice, resolveMediaUrl } from '../services/api';

export default function GadgetCard({ gadget, view = 'grid' }) {
  const { user, wishlistIds, toggleWishlist } = useAuth();
  const { compareItems, toggleCompare } = useCompare();
  const { showToast } = useToast();

  const isWishlisted = wishlistIds.includes(String(gadget._id));
  const isCompared = compareItems.some((item) => item._id === gadget._id);
  const isDonation = gadget.listingType === 'donate' || gadget.price === 0;
  const discount =
    gadget.originalPrice && gadget.originalPrice > gadget.price && gadget.price > 0
      ? Math.round(((gadget.originalPrice - gadget.price) / gadget.originalPrice) * 100)
      : 0;

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      showToast('Please sign in to save gadgets to your wishlist.', 'info');
      return;
    }
    try {
      const res = await toggleWishlist(gadget._id);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update wishlist.', 'error');
    }
  };

  const handleCompare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCompare(gadget);
    showToast(isCompared ? 'Removed from comparison.' : 'Added to comparison tray.', 'info');
  };

  const mainImage = resolveMediaUrl(gadget.images?.[0]);

  if (view === 'list') {
    return (
      <Link
        to={`/gadgets/${gadget._id}`}
        className="group flex flex-col sm:flex-row gap-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm hover:shadow-soft hover:border-electric-500/40 transition-all duration-200"
      >
        <div className="relative h-44 sm:h-40 sm:w-56 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
          <img
            src={mainImage}
            alt={gadget.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {isDonation && (
            <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-white">
              <Gift className="h-3 w-3" /> Free Donation
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-electric-500/10 px-2.5 py-0.5 text-xs font-semibold text-electric-600 dark:text-electric-400">
                {gadget.categoryName}
              </span>
              <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                {gadget.condition}
              </span>
              {gadget.exchangeAvailable && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-royal-500/10 px-2.5 py-0.5 text-xs font-semibold text-royal-600 dark:text-royal-400">
                  <Repeat className="h-3 w-3" /> Exchange Open
                </span>
              )}
            </div>
            <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white group-hover:text-electric-600 dark:group-hover:text-electric-400 transition">
              {gadget.title}
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 line-clamp-2">
              {gadget.description}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-navy-900 dark:text-white">
                {formatPrice(gadget.price, gadget.listingType)}
              </span>
              {gadget.originalPrice > gadget.price && gadget.price > 0 && (
                <span className="text-xs text-slate-400 line-through">${gadget.originalPrice}</span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-electric-500" />
                {gadget.university}
              </span>
              <button
                onClick={handleCompare}
                title="Compare"
                className={`rounded-lg p-2 border transition ${
                  isCompared
                    ? 'border-electric-500 bg-electric-500 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Scale className="h-4 w-4" />
              </button>
              <button
                onClick={handleWishlist}
                title="Save to Wishlist"
                className={`rounded-lg p-2 border transition ${
                  isWishlisted
                    ? 'border-rose-500 bg-rose-500/10 text-rose-500'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/gadgets/${gadget._id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-soft hover:-translate-y-1 hover:border-electric-500/40 transition-all duration-200"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img
          src={mainImage}
          alt={gadget.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Top Badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {isDonation ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-white shadow">
              <Gift className="h-3 w-3" /> Donate
            </span>
          ) : (
            <span className="rounded-full bg-navy-900/85 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-white">
              {gadget.condition}
            </span>
          )}
          {gadget.exchangeAvailable && (
            <span className="inline-flex items-center gap-1 rounded-full bg-royal-600/90 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-white">
              <Repeat className="h-3 w-3" /> Swap
            </span>
          )}
          {discount > 0 && (
            <span className="rounded-full bg-electric-500 px-2 py-1 text-[11px] font-bold text-white">
              -{discount}%
            </span>
          )}
        </div>

        {/* Action Overlay Buttons */}
        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          <button
            onClick={handleWishlist}
            title="Wishlist"
            className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition ${
              isWishlisted
                ? 'bg-rose-500 text-white shadow'
                : 'bg-white/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-200 hover:bg-white'
            }`}
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            onClick={handleCompare}
            title="Compare gadget"
            className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition ${
              isCompared
                ? 'bg-electric-500 text-white shadow'
                : 'bg-white/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-200 hover:bg-white'
            }`}
          >
            <Scale className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-electric-600 dark:text-electric-400">
              {gadget.categoryName}
            </span>
            <span>{gadget.brand}</span>
          </div>
          <h3 className="mt-1.5 font-bold text-slate-900 dark:text-white line-clamp-2 group-hover:text-electric-600 dark:group-hover:text-electric-400 transition">
            {gadget.title}
          </h3>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-extrabold text-navy-900 dark:text-white">
                {formatPrice(gadget.price, gadget.listingType)}
              </span>
              {gadget.originalPrice > gadget.price && gadget.price > 0 && (
                <span className="text-xs text-slate-400 line-through">${gadget.originalPrice}</span>
              )}
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 truncate max-w-[150px]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-electric-500" />
              {gadget.university}
            </span>
            {gadget.seller?.isVerifiedStudent && (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
