import { Link } from 'react-router-dom';
import { Check, Scale, Trash2, X } from 'lucide-react';
import { useCompare } from '../context/CompareContext';
import { formatPrice, resolveMediaUrl } from '../services/api';

export default function CompareModal() {
  const { compareItems, isCompareOpen, setIsCompareOpen, removeCompare, clearCompare } = useCompare();

  if (compareItems.length === 0) return null;

  return (
    <>
      {/* Floating Compare Bar */}
      {!isCompareOpen && (
        <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 flex items-center gap-3 rounded-2xl border border-electric-500/30 bg-navy-900/95 px-4 py-2.5 text-white shadow-xl backdrop-blur-md">
          <Scale className="h-4 w-4 text-electric-400" />
          <span className="text-xs sm:text-sm font-semibold">
            {compareItems.length} gadget{compareItems.length > 1 ? 's' : ''} selected to compare
          </span>
          <button
            onClick={() => setIsCompareOpen(true)}
            className="rounded-xl bg-electric-500 px-3 py-1.5 text-xs font-bold hover:bg-electric-400 transition"
          >
            Compare Now
          </button>
          <button
            onClick={clearCompare}
            className="rounded-lg p-1 text-slate-300 hover:bg-white/10"
            title="Clear comparison"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Comparison Modal */}
      {isCompareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <Scale className="h-5 w-5 text-electric-500" />
                <h3 className="text-lg font-extrabold">Side-by-Side Gadget Comparison</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={clearCompare}
                  className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
                <button
                  onClick={() => setIsCompareOpen(false)}
                  className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="max-h-[75vh] overflow-x-auto p-6">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr>
                    <th className="w-36 pb-4 text-xs font-bold uppercase text-slate-400">Specification</th>
                    {compareItems.map((item) => (
                      <th key={item._id} className="pb-4 px-3 align-top">
                        <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 p-3">
                          <button
                            onClick={() => removeCompare(item._id)}
                            className="absolute right-2 top-2 rounded-full bg-slate-100 dark:bg-slate-800 p-1 text-slate-500 hover:text-rose-500"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                          <img
                            src={resolveMediaUrl(item.images?.[0])}
                            alt={item.title}
                            className="h-28 w-full rounded-xl object-cover"
                          />
                          <Link
                            to={`/gadgets/${item._id}`}
                            onClick={() => setIsCompareOpen(false)}
                            className="mt-2 block font-bold text-slate-900 dark:text-white hover:text-electric-500 line-clamp-2"
                          >
                            {item.title}
                          </Link>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr>
                    <td className="py-3 font-semibold text-slate-500">Price</td>
                    {compareItems.map((item) => (
                      <td key={item._id} className="px-3 py-3 font-extrabold text-electric-600 dark:text-electric-400">
                        {formatPrice(item.price, item.listingType)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-slate-500">Category</td>
                    {compareItems.map((item) => (
                      <td key={item._id} className="px-3 py-3">{item.categoryName}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-slate-500">Brand / Model</td>
                    {compareItems.map((item) => (
                      <td key={item._id} className="px-3 py-3">{item.brand} {item.model}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-slate-500">Condition</td>
                    {compareItems.map((item) => (
                      <td key={item._id} className="px-3 py-3">
                        <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold">
                          {item.condition}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-slate-500">University</td>
                    {compareItems.map((item) => (
                      <td key={item._id} className="px-3 py-3">{item.university}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-slate-500">Exchange Open</td>
                    {compareItems.map((item) => (
                      <td key={item._id} className="px-3 py-3">
                        {item.exchangeAvailable ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                            <Check className="h-4 w-4" /> Yes
                          </span>
                        ) : (
                          <span className="text-slate-400">No</span>
                        )}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
