import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Upload, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    studentId: '',
    email: '',
    university: '',
    department: '',
    phone: '',
    password: ''
  });
  const [profileFile, setProfileFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (e) => {
    setErrorMsg('');
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Please select a JPG, PNG, or WEBP image.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Profile picture must be under 5MB.', 'error');
      return;
    }
    setProfileFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (form.password.length < 6) {
      const msg = 'Password must be at least 6 characters.';
      setErrorMsg(msg);
      showToast(msg, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (profileFile) {
        fd.append('profilePicture', profileFile);
      }
      const res = await register(fd);
      showToast('Account created! Please verify your university email.', 'success');
      navigate('/verify-email', {
        state: {
          email: form.email,
          devCode: res.devVerificationCode
        }
      });
    } catch (err) {
      const msg = !err.response
        ? 'Cannot reach the backend API server. Please ensure the server is running or try again.'
        : err.response?.data?.message || 'Registration failed.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-900 via-electric-500 to-royal-500 text-white shadow-glow">
            <UserPlus className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">
              Student Registration
            </h1>
            <p className="text-sm text-slate-500">
              Join your campus gadget exchange network with your student credentials.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          {errorMsg && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-600 dark:text-rose-400">
              {errorMsg}
            </div>
          )}
          {/* Profile Picture Upload */}
          <div className="flex items-center gap-5 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4">
            <img
              src={preview || 'https://api.dicebear.com/9.x/avataaars/svg?seed=NewStudent'}
              alt="Profile preview"
              className="h-16 w-16 rounded-2xl object-cover bg-slate-100"
            />
            <div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition">
                <Upload className="h-4 w-4 text-electric-500" />
                Upload Profile Picture
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFile}
                  className="hidden"
                />
              </label>
              <p className="mt-1.5 text-xs text-slate-400">JPG, PNG, or WEBP up to 5MB (optional).</p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Full Name</label>
              <input
                name="fullName"
                required
                value={form.fullName}
                onChange={handleChange}
                placeholder="Jordan Kim"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Student ID</label>
              <input
                name="studentId"
                required
                value={form.studentId}
                onChange={handleChange}
                placeholder="STU-2026-4410"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                University Email
              </label>
              <input
                name="email"
                type="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="jordan.kim@university.edu"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                University Name
              </label>
              <input
                name="university"
                required
                value={form.university}
                onChange={handleChange}
                placeholder="Stanford University"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Department</label>
              <input
                name="department"
                required
                value={form.department}
                onChange={handleChange}
                placeholder="Computer Science"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                Phone Number
              </label>
              <input
                name="phone"
                required
                value={form.phone}
                onChange={handleChange}
                placeholder="+1 (555) 234-5678"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Password</label>
            <input
              name="password"
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={handleChange}
              placeholder="Minimum 6 characters"
              className="input-field"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? 'Creating Account...' : 'Create Student Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already registered?{' '}
          <Link to="/login" className="font-bold text-electric-600 hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
