import { Link } from 'react-router-dom';
import { Cpu, Mail, MapPin, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 dark:border-slate-800 bg-navy-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2.5 text-white">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-electric-500 to-royal-500">
                <Cpu className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold tracking-tight">Campus Gadget Hub</span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              The verified student-to-student marketplace to buy, sell, exchange, and donate electronics safely right on campus.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-xs text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              .edu Verified Campus Network
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Marketplace</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><Link to="/marketplace?category=Laptops" className="hover:text-white transition">Laptops & MacBooks</Link></li>
              <li><Link to="/marketplace?category=Smartphones" className="hover:text-white transition">Smartphones</Link></li>
              <li><Link to="/marketplace?category=Tablets" className="hover:text-white transition">Tablets & iPads</Link></li>
              <li><Link to="/marketplace?listingType=exchange" className="hover:text-white transition">Swap & Exchange</Link></li>
              <li><Link to="/marketplace?listingType=donate" className="hover:text-white transition">Student Donations</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Platform</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><Link to="/add-gadget" className="hover:text-white transition">Sell or Exchange a Gadget</Link></li>
              <li><Link to="/dashboard" className="hover:text-white transition">Student Dashboard</Link></li>
              <li><Link to="/exchanges" className="hover:text-white transition">Exchange Manager</Link></li>
              <li><Link to="/messages" className="hover:text-white transition">Campus Messaging</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Verify Student Account</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Campus Support</h4>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-electric-400" />
                support@campusgadgethub.edu
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-royal-400" />
                Inter-University Student Tech Network
              </li>
            </ul>
            <p className="mt-4 text-xs text-slate-500">
              Always meet in well-lit campus student centers or libraries when completing exchanges.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Campus Gadget Hub. Built for University & College Students.</p>
          <p>Safe • Sustainable • Student-Powered</p>
        </div>
      </div>
    </footer>
  );
}
