import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Grid3X3, List, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import api from '../services/api';
import GadgetCard from '../components/GadgetCard';

const CONDITIONS = ['all', 'New', 'Like New', 'Good', 'Fair'];

export default function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [gadgets, setGadgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [demoMode, setDemoMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || 'all',
    condition: searchParams.get('condition') || 'all',
    university: searchParams.get('university') || 'all',
    listingType: searchParams.get('listingType') || 'all',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    exchangeAvailable: searchParams.get('exchangeAvailable') === 'true',
    featured: searchParams.get('featured') === 'true',
    sort: searchParams.get('sort') || 'newest',
    page: Number(searchParams.get('page')) || 1
  });

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/gadgets/meta/universities')])
      .then(([catRes, uniRes]) => {
        setCategories(catRes.data.categories || []);
        setUniversities(uniRes.data.universities || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const urlCat = searchParams.get('category') || 'all';
    const urlSearch = searchParams.get('search') || '';
    const urlType = searchParams.get('listingType') || 'all';
    const urlFeat = searchParams.get('featured') === 'true';
    const urlExchange = searchParams.get('exchangeAvailable') === 'true';
    setFilters((prev) => ({
      ...prev,
      category: urlCat,
      search: urlSearch,
      listingType: urlType,
      featured: urlFeat,
      exchangeAvailable: urlExchange,
      page: 1
    }));
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    async function loadGadgets() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (filters.search.trim()) params.set('search', filters.search.trim());
        if (filters.category !== 'all') params.set('category', filters.category);
        if (filters.condition !== 'all') params.set('condition', filters.condition);
        if (filters.university !== 'all') params.set('university', filters.university);
        if (filters.listingType !== 'all') params.set('listingType', filters.listingType);
        if (filters.minPrice !== '') params.set('minPrice', filters.minPrice);
        if (filters.maxPrice !== '') params.set('maxPrice', filters.maxPrice);
        if (filters.exchangeAvailable) params.set('exchangeAvailable', 'true');
        if (filters.featured) params.set('featured', 'true');
        params.set('sort', filters.sort);
        params.set('page', String(filters.page));
        params.set('limit', '12');

        const res = await api.get(`/gadgets?${params.toString()}`);
        if (!active) return;
        setGadgets(res.data.gadgets || []);
        setPagination(res.data.pagination || { total: 0, page: 1, pages: 1 });
        setDemoMode(Boolean(res.data.demoMode));
        setErrorMsg('');
      } catch (err) {
        if (active) {
          setGadgets([]);
          setErrorMsg(err.response?.data?.message || 'Unable to load marketplace gadgets.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadGadgets();
    return () => {
      active = false;
    };
  }, [filters]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: key === 'page' ? value : 1 }));
  };

  const resetFilters = () => {
    setSearchParams({});
    setFilters({
      search: '',
      category: 'all',
      condition: 'all',
      university: 'all',
      listingType: 'all',
      minPrice: '',
      maxPrice: '',
      exchangeAvailable: false,
      featured: false,
      sort: 'newest',
      page: 1
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-navy-900 dark:text-white">
            Campus Gadget Marketplace
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Browse {pagination.total} verified listings across campus universities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="btn-secondary lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>

          <select
            value={filters.sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-semibold focus:border-electric-500 focus:outline-none"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="popular">Most Popular</option>
          </select>

          <div className="flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
            <button
              onClick={() => setView('grid')}
              title="Grid view"
              className={`rounded-lg p-1.5 transition ${
                view === 'grid' ? 'bg-electric-500 text-white' : 'text-slate-500'
              }`}
            >
              <Grid3X3 className="h-4 w-4" />
            </button>
            <button
              onClick={() => setView('list')}
              title="List view"
              className={`rounded-lg p-1.5 transition ${
                view === 'list' ? 'bg-electric-500 text-white' : 'text-slate-500'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Sidebar Filters */}
        <aside
          className={`lg:col-span-3 space-y-5 ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-extrabold text-navy-900 dark:text-white">
                <Filter className="h-4 w-4 text-electric-500" />
                Refine Results
              </span>
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-electric-600 hover:underline"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>

            {/* Search */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                Search
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => updateFilter('search', e.target.value)}
                  placeholder="Keyword, brand, model..."
                  className="input-field pl-9 py-2"
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                Category
              </label>
              <select
                value={filters.category}
                onChange={(e) => updateFilter('category', e.target.value)}
                className="input-field py-2"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.name}>
                    {c.name} ({c.gadgetCount || 0})
                  </option>
                ))}
              </select>
            </div>

            {/* Listing Type */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                Listing Type
              </label>
              <select
                value={filters.listingType}
                onChange={(e) => updateFilter('listingType', e.target.value)}
                className="input-field py-2"
              >
                <option value="all">All Types</option>
                <option value="sell">For Sale</option>
                <option value="exchange">For Exchange</option>
                <option value="donate">Free / Donate</option>
              </select>
            </div>

            {/* Condition */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                Condition
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CONDITIONS.map((cond) => (
                  <button
                    key={cond}
                    onClick={() => updateFilter('condition', cond)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      filters.condition === cond
                        ? 'bg-electric-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cond === 'all' ? 'Any' : cond}
                  </button>
                ))}
              </div>
            </div>

            {/* University */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                University
              </label>
              <select
                value={filters.university}
                onChange={(e) => updateFilter('university', e.target.value)}
                className="input-field py-2"
              >
                <option value="all">All Campuses</option>
                {universities.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                Price Range ($)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  placeholder="Min"
                  value={filters.minPrice}
                  onChange={(e) => updateFilter('minPrice', e.target.value)}
                  className="input-field py-2"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Max"
                  value={filters.maxPrice}
                  onChange={(e) => updateFilter('maxPrice', e.target.value)}
                  className="input-field py-2"
                />
              </div>
            </div>

            {/* Exchange Toggle */}
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
              <input
                type="checkbox"
                checked={filters.exchangeAvailable}
                onChange={(e) => updateFilter('exchangeAvailable', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-electric-600 focus:ring-electric-500"
              />
              Open to Exchange Only
            </label>
          </div>
        </aside>

        {/* Results */}
        <div className="lg:col-span-9">
          {demoMode && (
            <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
              <strong>Preview Catalog Mode:</strong> Browsing built-in sample gadgets. Configure <code className="font-mono font-bold">MONGO_URI</code> in Vercel Environment Variables to enable live database persistence and authentication.
            </div>
          )}
          {errorMsg && (
            <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              {errorMsg}
            </div>
          )}
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-80 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
              ))}
            </div>
          ) : gadgets.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-14 text-center">
              <p className="text-lg font-bold text-slate-800 dark:text-white">
                No matching gadgets found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing some filters or searching another campus category.
              </p>
              <button onClick={resetFilters} className="btn-primary mt-5">
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div
                className={
                  view === 'grid'
                    ? 'grid gap-6 sm:grid-cols-2 xl:grid-cols-3'
                    : 'flex flex-col gap-4'
                }
              >
                {gadgets.map((g) => (
                  <GadgetCard key={g._id} gadget={g} view={view} />
                ))}
              </div>

              {pagination.pages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => updateFilter('page', p)}
                      className={`h-9 w-9 rounded-xl text-sm font-bold transition ${
                        pagination.page === p
                          ? 'bg-electric-500 text-white shadow'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
