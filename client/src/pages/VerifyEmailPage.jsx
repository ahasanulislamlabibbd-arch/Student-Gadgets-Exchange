import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MailCheck, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function VerifyEmailPage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(location.state?.email || user?.email || '');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState(location.state?.devCode || '');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-email', { email, code });
      if (res.data.token) {
        localStorage.setItem('cgh_token', res.data.token);
      }
      if (user) {
        setUser(res.data.user);
      }
      showToast(res.data.message, 'success');
      navigate('/profile');
    } catch (err) {
      showToast(err.response?.data?.message || 'Verification failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const res = await api.post('/auth/resend-verification');
      if (res.data.token) {
        localStorage.setItem('cgh_token', res.data.token);
      }
      setDevCode(res.data.devVerificationCode || '');
      showToast(res.data.message, 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Sign in first to resend code.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-navy-900 dark:text-white">
          Verify University Email
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter the 6-digit verification code sent to your university inbox.
        </p>

        {devCode && (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            Demo Verification Code: <strong className="font-mono text-sm">{devCode}</strong>
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
              University Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
              Verification Code
            </label>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="6-digit code"
              className="input-field font-mono"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? 'Verifying...' : 'Verify Email'}
          </button>
        </form>

        {user && !user.isEmailVerified && (
          <button
            type="button"
            onClick={handleResend}
            className="mt-4 flex w-full items-center justify-center gap-2 text-xs font-semibold text-electric-600 hover:underline"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Generate / Resend Verification Code
          </button>
        )}
      </div>
    </div>
  );
}
