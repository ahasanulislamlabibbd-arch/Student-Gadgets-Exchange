import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Cpu, Lock, Mail, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const data = await login(email, password);
      showToast(`Welcome back, ${data.user.fullName}!`, 'success');
      navigate(data.user.role === 'admin' ? '/admin' : redirectTo);
    } catch (err) {
      const msg = !err.response
        ? 'Cannot reach the backend API server. Please ensure the server is running or try again.'
        : err.response?.data?.message || 'Login failed. Check your credentials.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setErrorMsg('');
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-5xl items-center justify-center px-4 py-12">
      <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl md:grid-cols-2">
        {/* Left Banner */}
        <div className="hidden flex-col justify-between bg-gradient-to-br from-navy-950 via-navy-900 to-royal-600 p-10 text-white md:flex">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                <Cpu className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold">Campus Gadget Hub</span>
            </div>
            <h2 className="mt-10 text-3xl font-extrabold leading-tight">
              Welcome back to your campus tech community.
            </h2>
            <p className="mt-3 text-sm text-sky-100/90 leading-relaxed">
              Manage your listings, respond to exchange offers, and chat securely with verified university students.
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
            <p className="text-xs font-bold uppercase tracking-wider text-sky-200">Quick Demo Access</p>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => fillDemo('alex.rivera@stanford.edu', 'Student123!')}
                className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-left text-xs hover:bg-white/20 transition"
              >
                <span className="inline-flex items-center gap-2 font-semibold">
                  <UserCheck className="h-4 w-4 text-emerald-300" />
                  Demo Student (Alex Rivera)
                </span>
                <span className="text-sky-200">Fill</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('maya.lin@mit.edu', 'Student123!')}
                className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-left text-xs hover:bg-white/20 transition"
              >
                <span className="inline-flex items-center gap-2 font-semibold">
                  <UserCheck className="h-4 w-4 text-sky-300" />
                  Demo Student (Maya Lin)
                </span>
                <span className="text-sky-200">Fill</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@campusgadgethub.edu', 'Admin123!')}
                className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-left text-xs hover:bg-white/20 transition"
              >
                <span className="inline-flex items-center gap-2 font-semibold">
                  <ShieldCheck className="h-4 w-4 text-purple-300" />
                  Demo Admin Account
                </span>
                <span className="text-sky-200">Fill</span>
              </button>
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="p-8 sm:p-10">
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">Student Sign In</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Enter your university email and password to continue.
          </p>

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                University Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-semibold text-electric-600 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Mobile Demo Pills */}
          <div className="mt-6 flex flex-wrap gap-2 md:hidden">
            <button
              type="button"
              onClick={() => fillDemo('alex.rivera@stanford.edu', 'Student123!')}
              className="btn-secondary text-xs py-1.5"
            >
              Demo Student
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@campusgadgethub.edu', 'Admin123!')}
              className="btn-secondary text-xs py-1.5"
            >
              Demo Admin
            </button>
          </div>

          <p className="mt-6 text-center text-sm text-slate-500">
            New to Campus Gadget Hub?{' '}
            <Link to="/register" className="font-bold text-electric-600 hover:underline">
              Create student account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
