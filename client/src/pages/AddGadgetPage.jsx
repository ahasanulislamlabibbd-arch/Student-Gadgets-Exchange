import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, PlusCircle, X } from 'lucide-react';
import api, { resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AddGadgetPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: '',
    brand: '',
    model: '',
    price: '',
    originalPrice: '',
    condition: 'Like New',
    listingType: 'sell',
    description: '',
    university: user?.university || '',
    exchangeAvailable: true,
    exchangePreference: '',
    contactInfo: '',
    expiryDays: '60'
  });

  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [previews, setPreviews] = useState([]);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => {
        const cats = res.data.categories || [];
        setCategories(cats);
        if (!isEdit && cats.length > 0) {
          setForm((prev) => ({ ...prev, category: prev.category || cats[0]._id }));
        }
      })
      .catch(() => {});
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/gadgets/${id}`)
      .then((res) => {
        const g = res.data.gadget;
        setForm({
          title: g.title || '',
          category: g.category?._id || g.category || '',
          brand: g.brand || '',
          model: g.model || '',
          price: String(g.price ?? ''),
          originalPrice: g.originalPrice ? String(g.originalPrice) : '',
          condition: g.condition || 'Like New',
          listingType: g.listingType || 'sell',
          description: g.description || '',
          university: g.university || user?.university || '',
          exchangeAvailable: Boolean(g.exchangeAvailable),
          exchangePreference: g.exchangePreference || '',
          contactInfo: g.contactInfo || '',
          expiryDays: '60'
        });
        setExistingImages(g.images || []);
      })
      .catch(() => {
        showToast('Failed to load gadget for editing.', 'error');
        navigate('/profile');
      })
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
      ...(name === 'listingType' && value === 'donate' ? { price: '0', exchangeAvailable: false } : {})
    }));
  };

  const handleFileAdd = (e) => {
    const selected = Array.from(e.target.files || []);
    const total = existingImages.length + newFiles.length + selected.length;
    if (total > 6) {
      showToast('Maximum 6 images allowed per listing.', 'error');
      return;
    }
    setNewFiles((prev) => [...prev, ...selected]);
    setPreviews((prev) => [...prev, ...selected.map((f) => URL.createObjectURL(f))]);
  };

  const removeNewFile = (idx) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const removeExistingImage = (idx) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (isEdit) {
        fd.append('existingImages', JSON.stringify(existingImages));
      }
      newFiles.forEach((file) => fd.append('images', file));

      const res = isEdit
        ? await api.put(`/gadgets/${id}`, fd)
        : await api.post('/gadgets', fd);

      showToast(res.data.message, 'success');
      navigate(`/gadgets/${res.data.gadget._id}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save listing.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-900 via-electric-500 to-royal-500 text-white">
            <PlusCircle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">
              {isEdit ? 'Edit Gadget Listing' : 'Publish a Campus Gadget'}
            </h1>
            <p className="text-sm text-slate-500">
              Sell, exchange, or donate electronics to verified university students.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {/* Listing Type Pills */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase text-slate-500">
              Listing Purpose
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { value: 'sell', label: 'Sell Gadget' },
                { value: 'exchange', label: 'Exchange / Swap' },
                { value: 'donate', label: 'Donate Free' }
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      listingType: opt.value,
                      price: opt.value === 'donate' ? '0' : prev.price,
                      exchangeAvailable: opt.value === 'exchange' ? true : prev.exchangeAvailable
                    }))
                  }
                  className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                    form.listingType === opt.value
                      ? 'border-electric-500 bg-electric-500/10 text-electric-600 dark:text-electric-400'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                Gadget Title
              </label>
              <input
                name="title"
                required
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. MacBook Air M2 13.6-inch (16GB / 512GB)"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Category</label>
              <select
                name="category"
                required
                value={form.category}
                onChange={handleChange}
                className="input-field"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                Gadget Condition
              </label>
              <select
                name="condition"
                value={form.condition}
                onChange={handleChange}
                className="input-field"
              >
                <option value="New">New</option>
                <option value="Like New">Like New</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Brand</label>
              <input
                name="brand"
                required
                value={form.brand}
                onChange={handleChange}
                placeholder="Apple, Sony, Dell, Samsung..."
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Model</label>
              <input
                name="model"
                required
                value={form.model}
                onChange={handleChange}
                placeholder="M2 A2681, WH-1000XM5..."
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                Price ($)
              </label>
              <input
                name="price"
                type="number"
                min="0"
                required
                disabled={form.listingType === 'donate'}
                value={form.listingType === 'donate' ? '0' : form.price}
                onChange={handleChange}
                placeholder="250"
                className="input-field disabled:opacity-60"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                Original Retail Price ($) (optional)
              </label>
              <input
                name="originalPrice"
                type="number"
                min="0"
                value={form.originalPrice}
                onChange={handleChange}
                placeholder="499"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                University
              </label>
              <input
                name="university"
                required
                value={form.university}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                Listing Expiry
              </label>
              <select
                name="expiryDays"
                value={form.expiryDays}
                onChange={handleChange}
                className="input-field"
              >
                <option value="30">30 Days</option>
                <option value="60">60 Days</option>
                <option value="90">90 Days</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
              Description
            </label>
            <textarea
              name="description"
              required
              minLength={10}
              rows={4}
              value={form.description}
              onChange={handleChange}
              placeholder="Include specs, battery health, included accessories, and any cosmetic notes..."
              className="input-field"
            />
          </div>

          {/* Exchange Options */}
          {form.listingType !== 'donate' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-5 space-y-4">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold">
                <input
                  type="checkbox"
                  name="exchangeAvailable"
                  checked={form.exchangeAvailable}
                  onChange={handleChange}
                  className="h-4 w-4 rounded text-royal-600 focus:ring-royal-500"
                />
                Exchange Available (Accept swap proposals from other students)
              </label>
              {form.exchangeAvailable && (
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                    Exchange Preference
                  </label>
                  <input
                    name="exchangePreference"
                    value={form.exchangePreference}
                    onChange={handleChange}
                    placeholder="e.g. Open to iPad Air, Sony XM5 headphones, or mechanical keyboards"
                    className="input-field"
                  />
                </div>
              )}
            </div>
          )}

          {/* Contact Info */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
              Campus Meetup / Contact Information
            </label>
            <input
              name="contactInfo"
              required
              value={form.contactInfo}
              onChange={handleChange}
              placeholder="e.g. Engineering Quad or Student Union Lobby (or phone/campus handle)"
              className="input-field"
            />
          </div>

          {/* Multiple Images */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase text-slate-500">
              Upload Gadget Images (Up to 6)
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-6 text-center hover:border-electric-500 transition">
              <ImagePlus className="h-8 w-8 text-electric-500" />
              <span className="mt-2 text-sm font-semibold">Click to select multiple images</span>
              <span className="mt-1 text-xs text-slate-400">JPG, PNG, WEBP (max 5MB each)</span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileAdd}
                className="hidden"
              />
            </label>

            {(existingImages.length > 0 || previews.length > 0) && (
              <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
                {existingImages.map((img, idx) => (
                  <div key={`${img}-${idx}`} className="relative h-24 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                    <img src={resolveMediaUrl(img)} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(idx)}
                      className="absolute right-1 top-1 rounded-full bg-rose-600 p-1 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {previews.map((src, idx) => (
                  <div key={`${src}-${idx}`} className="relative h-24 overflow-hidden rounded-xl border border-electric-500">
                    <img src={src} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeNewFile(idx)}
                      className="absolute right-1 top-1 rounded-full bg-rose-600 p-1 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5 text-base">
            {submitting
              ? isEdit
                ? 'Saving Changes...'
                : 'Publishing Listing...'
              : isEdit
                ? 'Save Listing Changes'
                : 'Publish Gadget Listing'}
          </button>
        </form>
      </div>
    </div>
  );
}
