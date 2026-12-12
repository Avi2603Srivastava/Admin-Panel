'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useDashboard } from '../../components/DashboardContext';
import RichTextEditor from '../../components/RichTextEditor';

const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').trim().replace(/\/+$/, '').replace(/\/api$/, '');

function getToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('token') : null;
}

async function apiReq(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const res = await fetch(`${API}/api${path}`, {
    headers: {
      ...(!isFormData && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  });
  const data = await res.json();
  if (!res.ok || data.success === false) throw new Error(data.message || 'Request failed');
  return data;
}

function useToast() {
  const [msg, setMsg]   = useState('');
  const [show, setShow] = useState(false);
  function showToast(m) { setMsg(m); setShow(true); setTimeout(() => setShow(false), 2600); }
  const ToastUI = show ? (
    <div className="fixed bottom-6 right-6 bg-slate-900 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm shadow-xl border border-white/10 z-50">{msg}</div>
  ) : null;
  return { showToast, ToastUI };
}

export default function SliderForm({ mode, id }) {
  const router = useRouter();
  const { isDark } = useDashboard();
  const { showToast, ToastUI } = useToast();

  const [saving, setSaving]   = useState(false);
  const [loading, setLoading] = useState(mode === 'edit');
  const [attachment, setAttachment] = useState(null);
  const [existingImage, setExistingImage] = useState('');

  const [form, setForm] = useState({
    name:        '',
    sequence:    '',
    description: '',
    isActive:    false,
    isPublish:   false,
  });

  function set(field, val) { setForm(prev => ({ ...prev, [field]: val })); }

  useEffect(() => {
    if (mode !== 'edit' || !id) return;
    apiReq(`/sliders/${id}`)
      .then(res => {
        const d = res.data || {};
        setForm({
          name:        d.name        || d.title       || '',
          sequence:    d.sequence    ?? d.order       ?? '',
          description: d.description || '',
          isActive:    !!d.isActive  || !!d.active,
          isPublish:   !!d.isPublish || !!d.publish,
        });
        setExistingImage(d.image || d.imageUrl || d.attachmentPath || '');
      })
      .catch(err => showToast('Load failed: ' + err.message))
      .finally(() => setLoading(false));
  }, [mode, id]);

  async function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim())     { showToast('Name is required');     return; }
    if (form.sequence.toString().trim() === '' || Number(form.sequence) < 0) {
      showToast('Valid Sequence (0 or higher) is required');
      return;
    }
    if (mode === 'add' && !attachment) { showToast('Attachment image is required'); return; }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name',        form.name.trim());
      fd.append('title',       form.name.trim());
      fd.append('sequence',    form.sequence);
      fd.append('order',       form.sequence);
      fd.append('description', form.description);
      fd.append('isActive',    form.isActive);
      fd.append('isPublish',   form.isPublish);
      if (attachment) fd.append('image', attachment);

      if (mode === 'edit') {
        await apiReq(`/sliders/${id}`, { method:'PUT', body:fd });
        showToast('Updated successfully!');
      } else {
        await apiReq('/sliders', { method:'POST', body:fd });
        showToast('Saved successfully!');
      }
      setTimeout(() => router.push('/Dashboard/sliders'), 1000);
    } catch(err) {
      showToast(err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  }

  const cardSurface = isDark
    ? 'bg-slate-900/75 border-white/10 text-slate-100'
    : 'bg-white/95 border-slate-200/90 text-slate-900 shadow-sm';
  const inputClass = isDark
    ? 'bg-slate-800/75 border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500';

  if (loading) {
    return <div className="p-10 text-center text-xs sm:text-sm text-slate-400">Loading slider...</div>;
  }

  return (
    <div className="space-y-5">
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 ${cardSurface}`}>
        <h1 className="text-lg sm:text-xl font-extrabold tracking-tight m-0">
          {mode === 'edit' ? 'Edit Slider' : 'Add Slider'}
        </h1>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          ⌂ <Link href="/Dashboard/sliders" className="hover:underline no-underline text-inherit">Sliders</Link> / Detail
        </span>
      </div>

      <form onSubmit={handleSave}>
        <div className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
          <div className="bg-rose-600 px-5 py-3 text-white text-sm font-bold">
            Slider Details
          </div>

          <div className="p-4 sm:p-6 md:px-10 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Name <span className="text-rose-500">*</span></label>
                <input className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`} placeholder="Please Enter Name" value={form.name} onChange={e=>set('name',e.target.value)}/>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Sequence <span className="text-rose-500">*</span></label>
                <input className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`} type="number" placeholder="Please Enter Sequence" value={form.sequence} onChange={e=>set('sequence',e.target.value)} min="0"/>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Description</label>
              <RichTextEditor value={form.description} onChange={val=>set('description',val)}/>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Slider Image (jpg,jpeg,png,webp,svg) {mode === 'add' && <span className="text-rose-500">*</span>}
                </label>
                <div className={`flex rounded-xl border overflow-hidden ${inputClass}`}>
                  <span className="flex-1 px-3 py-2 text-xs text-slate-400 truncate">
                    {attachment ? attachment.name : existingImage ? '(current image)' : 'No file selected'}
                  </span>
                  <label className="bg-pink-600 hover:bg-pink-500 text-white px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap">
                    Choose File
                    <input type="file" accept=".jpg,.jpeg,.png,.webp,.svg" className="hidden" onChange={e=>setAttachment(e.target.files?.[0] || null)}/>
                  </label>
                </div>
                {existingImage && !attachment && (
                  <img src={existingImage.startsWith('http') ? existingImage : `${API}${existingImage}`}
                    alt="current" className="mt-2 h-16 rounded-lg border border-slate-200 dark:border-white/10 object-cover"/>
                )}
              </div>

              <div className="flex items-center gap-6 md:pt-7">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input type="checkbox" checked={form.isActive} onChange={e=>set('isActive',e.target.checked)} className="w-4 h-4 accent-indigo-600 cursor-pointer"/>
                  Is Active
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input type="checkbox" checked={form.isPublish} onChange={e=>set('isPublish',e.target.checked)} className="w-4 h-4 accent-indigo-600 cursor-pointer"/>
                  Is Publish
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-200/70 dark:border-white/10">
            <Link href="/Dashboard/sliders"
              className={`px-5 py-2 rounded-xl border text-xs sm:text-sm font-semibold no-underline ${
                isDark ? 'border-white/10 text-slate-300 hover:bg-white/5' : 'border-slate-300 text-slate-600 hover:bg-slate-50'
              }`}>
              Cancel
            </Link>
            <button type="submit" disabled={saving}
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60">
              {saving ? 'Saving...' : 'Save & Close'}
            </button>
          </div>
        </div>
      </form>
      {ToastUI}
    </div>
  );
}
