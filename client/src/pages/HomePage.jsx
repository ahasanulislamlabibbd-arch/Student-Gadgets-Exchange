import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Cpu,
  Gamepad2,
  Gift,
  Headphones,
  Keyboard,
  Laptop,
  MessageSquare,
  Repeat,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Tablet,
  Watch,
  Zap
} from 'lucide-react';
import api from '../services/api';
import GadgetCard from '../components/GadgetCard';
import { useCompare } from '../context/CompareContext';

const ICON_MAP = {
  Smartphone,
  Laptop,
  Tablet,
  Watch,
  Headphones,
  Camera,
  Gamepad2,
  Keyboard,
  Cpu
};

export default function HomePage() {
  const navigate = useNavigate();
  const { recentlyViewed } = useCompare();

  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [recent, setRecent] = useState([]);
  const [demoMode, setDemoMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHome() {
      setErrorMsg('');
      try {
        const [catRes, featRes, recRes] = await Promise.all([
          api.get('/categories'),
          api.get('/gadgets?featured=true&limit=4'),
          api.get('/gadgets?sort=newest&limit=8')
        ]);
        setCategories(catRes.data.categories || []);
        setFeatured(featRes.data.gadgets || []);
        setRecent(recRes.data.gadgets || []);
        setDemoMode(Boolean(catRes.data.demoMode || featRes.data.demoMode || recRes.data.demoMode));
      } catch (err) {
        setErrorMsg(
          err.response?.data?.message || 'Unable to load campus gadgets right now. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    }
    loadHome();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/marketplace?search=${encodeURIComponent(q)}` : '/marketplace');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-royal-600/90 text-white">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-electric-500/20 blur-3xl" />
        <div className="absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-royal-500/25 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold text-sky-200 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Verified Campus Electronics Marketplace
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.1]">
                Buy, Sell &amp; Exchange Gadgets Within Your Campus
              </h1>

              <p className="mt-5 max-w-2xl text-base sm:text-lg text-slate-200 leading-relaxed">
                Trade laptops, smartphones, iPads, headphones, and study tech directly with verified university students. Save money, swap unused gear, or donate to incoming freshmen.
              </p>

              {/* Hero Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mt-8 flex flex-col sm:flex-row gap-2.5 rounded-2xl bg-white/10 p-2 backdrop-blur-md border border-white/15"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-300" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search MacBook, iPhone 15, iPad Air, Sony XM5..."
                    className="w-full rounded-xl bg-white px-11 py-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-electric-500 to-royal-500 px-6 py-3.5 text-sm font-bold text-white shadow-glow hover:brightness-110 transition"
                >
                  Explore Gadgets
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-6 text-xs sm:text-sm text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" /> .edu Verified Students
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Repeat className="h-4 w-4 text-sky-400" /> Zero-Fee Gadget Swaps
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Gift className="h-4 w-4 text-purple-300" /> Campus Tech Donations
                </span>
              </div>
            </div>

            {/* Hero Showcase Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-xl shadow-2xl">
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-navy-950/70 p-4 border border-white/10">
                    <Laptop className="h-7 w-7 text-electric-400" />
                    <p className="mt-3 text-2xl font-extrabold">45% Avg</p>
                    <p className="text-xs text-slate-300">Savings vs retail price</p>
                  </div>
                  <div className="rounded-2xl bg-navy-950/70 p-4 border border-white/10">
                    <Repeat className="h-7 w-7 text-royal-400" />
                    <p className="mt-3 text-2xl font-extrabold">1-Click</p>
                    <p className="text-xs text-slate-300">Gadget swap proposals</p>
                  </div>
                  <div className="rounded-2xl bg-navy-950/70 p-4 border border-white/10">
                    <ShieldCheck className="h-7 w-7 text-emerald-400" />
                    <p className="mt-3 text-2xl font-extrabold">100%</p>
                    <p className="text-xs text-slate-300">Student ID &amp; email checks</p>
                  </div>
                  <div className="rounded-2xl bg-navy-950/70 p-4 border border-white/10">
                    <MessageSquare className="h-7 w-7 text-sky-400" />
                    <p className="mt-3 text-2xl font-extrabold">Direct</p>
                    <p className="text-xs text-slate-300">In-app campus chat</p>
                  </div>
                </div>
                <div className="mt-5 flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-sky-200">Got an unused gadget?</p>
                    <p className="text-sm font-bold">List it on campus in 60 seconds</p>
                  </div>
                  <Link
                    to="/add-gadget"
                    className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-navy-900 hover:bg-slate-100 transition"
                  >
                    List Now
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Browse by Category */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {demoMode && (
          <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
            <strong>Preview Catalog Mode:</strong> Showing built-in sample campus gadgets. Add <code className="font-mono font-bold">MONGO_URI</code> in Vercel Environment Variables to enable student accounts, Admin tools, and live listings.
          </div>
        )}
        {errorMsg && (
          <div className="mb-8 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
            {errorMsg}
          </div>
        )}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-electric-600 dark:text-electric-400">
              Categories
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
              Browse by Category
            </h2>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-electric-600 dark:text-electric-400 hover:underline"
          >
            View all listings <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((cat) => {
            const Icon = ICON_MAP[cat.icon] || Cpu;
            return (
              <Link
                key={cat._id}
                to={`/marketplace?category=${encodeURIComponent(cat.name)}`}
                className="group flex flex-col items-start rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:border-electric-500/40 hover:shadow-soft hover:-translate-y-0.5 transition-all"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-electric-500/15 to-royal-500/15 text-electric-600 dark:text-electric-400 group-hover:scale-110 transition">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3.5 text-sm font-bold text-slate-900 dark:text-white">{cat.name}</h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {cat.gadgetCount || 0} available
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Gadgets */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-royal-600 dark:text-royal-400">
              Handpicked Deals
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
              Featured Campus Gadgets
            </h2>
          </div>
          <Link
            to="/marketplace?featured=true"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-electric-600 dark:text-electric-400 hover:underline"
          >
            See all featured <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((gadget) => (
              <GadgetCard key={gadget._id} gadget={gadget} />
            ))}
          </div>
        )}
      </section>

      {/* Recently Added Gadgets */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-electric-600 dark:text-electric-400">
              Fresh on Campus
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
              Recently Added Gadgets
            </h2>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-electric-600 dark:text-electric-400 hover:underline"
          >
            Browse marketplace <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {recent.map((gadget) => (
            <GadgetCard key={gadget._id} gadget={gadget} />
          ))}
        </div>
      </section>

      {/* Recently Viewed (if any) */}
      {recentlyViewed.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h3 className="text-lg font-extrabold text-navy-900 dark:text-white">Recently Viewed</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewed.slice(0, 4).map((gadget) => (
              <GadgetCard key={gadget._id} gadget={gadget} />
            ))}
          </div>
        </section>
      )}

      {/* How It Works */}
      <section className="bg-slate-100/80 dark:bg-slate-900/50 py-16 mt-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-electric-600 dark:text-electric-400">
              Simple Process
            </span>
            <h2 className="mt-1 text-3xl font-extrabold text-navy-900 dark:text-white">
              How It Works
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Designed for busy students—safe, transparent, and fast from listing to campus handoff.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Verify Your Student ID',
                desc: 'Register with your university email and student ID to unlock campus trust badges.'
              },
              {
                step: '02',
                title: 'List or Browse Gear',
                desc: 'Post gadgets to sell, swap, or donate—or filter listings by campus, price, and condition.'
              },
              {
                step: '03',
                title: 'Chat or Propose a Swap',
                desc: 'Send direct messages or offer one of your listed gadgets in an exchange proposal.'
              },
              {
                step: '04',
                title: 'Meet & Complete Safely',
                desc: 'Inspect devices in person at your student union or library and mark the deal complete.'
              }
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-navy-900 to-electric-500 text-sm font-extrabold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Campus Gadget Hub */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-royal-600 dark:text-royal-400">
              Built for Higher Ed
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-navy-900 dark:text-white">
              Why Choose Campus Gadget Hub?
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400 leading-relaxed">
              Skip sketchy public classifieds and shipping delays. Every account is tied to a university campus, keeping deals local, trustworthy, and sustainable.
            </p>
            <div className="mt-6 space-y-4">
              {[
                {
                  icon: ShieldCheck,
                  title: 'Verified Student Community',
                  text: 'Admin-reviewed student verification badges and university email checks build real accountability.'
                },
                {
                  icon: Repeat,
                  title: 'Built-in Exchange Workflow',
                  text: 'Offer your own laptop, tablet, or accessories in exchange—no awkward spreadsheets or guesswork.'
                },
                {
                  icon: Zap,
                  title: 'Zero Listing Fees & Donations',
                  text: 'Keep 100% of your sale price or donate calculators and gear to fellow students.'
                }
              ].map((feat) => (
                <div key={feat.title} className="flex gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-electric-500/10 text-electric-600 dark:text-electric-400">
                    <feat.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white">{feat.title}</h4>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{feat.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Testimonials */}
          <div className="space-y-5">
            {[
              {
                name: 'Alex Rivera',
                school: 'Stanford University • CS Senior',
                quote:
                  'Swapped my iPad Air for studio headphones and sold my old keyboard right outside Gates Hall. Way safer than random online listings!'
              },
              {
                name: 'Maya Lin',
                school: 'MIT • Electrical Engineering',
                quote:
                  'Found a Canon R50 creator kit at half the retail cost from another verified student. The exchange tracker kept everything organized.'
              },
              {
                name: 'Liam Patel',
                school: 'UC Berkeley • Media & Design',
                quote:
                  'Donated my TI-84 calculator to an incoming freshman in two hours. Love how easy it is to pass tech forward on campus.'
              }
            ].map((t) => (
              <div
                key={t.name}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm"
              >
                <div className="flex items-center gap-1 text-amber-400">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span className="text-slate-900 dark:text-white">{t.name}</span>
                  <span>• {t.school}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-navy-900 via-electric-600 to-royal-600 p-8 sm:p-12 text-white shadow-xl">
          <div className="relative z-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                Ready to Upgrade or Trade Your Campus Tech?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-sky-100">
                Create your verified student account today and join thousands of peers buying, selling, and exchanging gadgets on campus.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/register"
                className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-navy-900 hover:bg-slate-100 transition"
              >
                Create Student Account
              </Link>
              <Link
                to="/marketplace"
                className="rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-bold text-white hover:bg-white/20 transition"
              >
                Browse Marketplace
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
