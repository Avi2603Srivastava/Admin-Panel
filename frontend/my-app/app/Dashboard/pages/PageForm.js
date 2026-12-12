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

  const headers = {
    ...(!(options.body instanceof FormData) && {
      'Content-Type': 'application/json',
    }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API}/api${path}`, {
    ...options,
    headers,
  });

  const data = await res.json();

  if (!res.ok || data.success === false) {
    throw new Error(data.message || 'Request failed');
  }

  return data;
}

function useToast() {
  const [msg, setMsg] = useState('');
  const [show, setShow] = useState(false);
  function showToast(m) { setMsg(m); setShow(true); setTimeout(() => setShow(false), 2600); }
  const ToastUI = show ? (
    <div className="fixed bottom-6 right-6 bg-slate-900 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm shadow-xl border border-white/10 z-50">{msg}</div>
  ) : null;
  return { showToast, ToastUI };
}

export default function PageForm({ mode, id }) {
  const router = useRouter();
  const { isDark } = useDashboard();
  const { showToast, ToastUI } = useToast();
  const [saving, setSaving]   = useState(false);
  const [loading, setLoading] = useState(mode === 'edit');
  const [menuOptions, setMenuOptions] = useState([]);

  const [form, setForm] = useState({
    pageHeading:      '',
    pageTitle:        '',
    metaKeywords:     '',
    metaDescriptions: '',
    menu:             '',
    link:             '',
    customUrl:        '',
    pageBody:         '',
    isActive:         false,
    isPublish:        false,
  });
  const [attachment, setAttachment] = useState(null);
  const [existingImage, setExistingImage] = useState('');

  useEffect(() => {
    apiReq('/menu').then(res => {
      function flatten(nodes, depth=0) {
        let out = [];
        for (const n of nodes) {
          out.push({ _id: n._id, name: '　'.repeat(depth) + n.name });
          if (n.children?.length) out = out.concat(flatten(n.children, depth+1));
        }
        return out;
      }
      setMenuOptions(flatten(res.data || []));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (mode !== 'edit' || !id) return;
    apiReq(`/pages/${id}`).then(res => {
      const d = res.data || {};
      setForm({
        pageHeading:      d.pageHeading || d.title || '',
        pageTitle:        d.pageTitle   || d.title || '',
        metaKeywords:     d.metaKeywords || '',
        metaDescriptions: d.metaDescriptions || '',
        menu:             (d.menu && typeof d.menu === 'object' ? d.menu._id : d.menu) || '',
        link:             d.link || '',
        customUrl:        d.customUrl || d.slug || '',
        pageBody:         d.pageBody || d.content || '',
        isActive:         !!d.isActive || !!d.active,
        isPublish:        !!d.isPublish || !!d.publish,
      });
      setExistingImage(d.featuredImage || '');
    }).catch(err => showToast('Load failed: ' + err.message))
      .finally(() => setLoading(false));
  }, [mode, id]);

  function set(field, val) { setForm(prev => ({ ...prev, [field]: val })); }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.pageHeading.trim()) { showToast('Page Heading is required'); return; }
    if (!form.pageTitle.trim())   { showToast('Page Title is required');   return; }
    setSaving(true);
    try {
      let body, headers = {};
      if (attachment) {
        const fd = new FormData();
        Object.entries(form).forEach(([k,v]) => {
          if (k === 'menu' && !v) return;
          fd.append(k, v);
        });
        fd.append('featuredImage', attachment);
        body = fd;
      } else {
        const payload = { ...form, menu: form.menu || null };
        body = JSON.stringify(payload);
        headers = { 'Content-Type': 'application/json' };
      }

      if (mode === 'edit') {
        await apiReq(`/pages/${id}`, { method:'PUT', body, headers });
        showToast('Updated successfully!');
      } else {
        await apiReq('/pages', { method:'POST', body, headers });
        showToast('Saved successfully!');
      }
      setTimeout(() => router.push('/Dashboard/pages'), 1000);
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
    return <div className="p-10 text-center text-xs sm:text-sm text-slate-400">Loading page...</div>;
  }

  return (
    <div className="space-y-5">
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 ${cardSurface}`}>
        <h1 className="text-lg sm:text-xl font-extrabold tracking-tight m-0">
          {mode==='edit' ? 'Edit Page' : 'Add Page'}
        </h1>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          ⌂ <Link href="/Dashboard/pages" className="hover:underline no-underline text-inherit">Pages</Link> / Detail
        </span>
      </div>

      <form onSubmit={handleSave}>
        <div className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
          <div className="bg-rose-600 px-5 py-3 text-white text-sm font-bold">
            Page Details
          </div>

          <div className="p-4 sm:p-6 md:px-10 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Page Heading <span className="text-rose-500">*</span></label>
                <input className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`} placeholder="Page Heading" value={form.pageHeading} onChange={e=>set('pageHeading',e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Page Title <span className="text-rose-500">*</span></label>
                <input className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`} placeholder="Page Title" value={form.pageTitle} onChange={e=>set('pageTitle',e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Meta Keywords</label>
                <input className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`} placeholder="Meta Keywords" value={form.metaKeywords} onChange={e=>set('metaKeywords',e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Meta Descriptions</label>
                <input className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`} placeholder="Meta Descriptions" value={form.metaDescriptions} onChange={e=>set('metaDescriptions',e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Menu</label>
                <select className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`} value={form.menu} onChange={e=>set('menu',e.target.value)}>
                  <option value="">-- Select Menu --</option>
                  {menuOptions.map(m => (
                    <option key={m._id} value={m._id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Link</label>
                <input className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`} placeholder="Please Enter Link" value={form.link} onChange={e=>set('link',e.target.value)} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Custom Url</label>
              <input className={`w-full max-w-lg px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`} placeholder="e.g. school-timings" value={form.customUrl} onChange={e=>set('customUrl',e.target.value)} />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Page Body</label>
              <RichTextEditor
                value={form.pageBody}
                onChange={val => set('pageBody', val)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Featured Image (jpg,jpeg,png,svg,webp)</label>
                <div className={`flex rounded-xl border overflow-hidden ${inputClass}`}>
                  <span className="flex-1 px-3 py-2 text-xs text-slate-400 truncate">
                    {attachment ? attachment.name : existingImage ? '(current image)' : 'No file selected'}
                  </span>
                  <label className="bg-pink-600 hover:bg-pink-500 text-white px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap">
                    Choose File
                    <input type="file" accept=".jpg,.jpeg,.png,.svg,.webp" className="hidden" onChange={e=>setAttachment(e.target.files?.[0] || null)} />
                  </label>
                </div>
                {existingImage && !attachment && (
                  <img src={existingImage.startsWith('http') ? existingImage : `${API}${existingImage}`}
                    alt="featured" className="mt-2 h-16 rounded-lg border border-slate-200 dark:border-white/10 object-cover" />
                )}
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input type="checkbox" checked={form.isActive} onChange={e=>set('isActive',e.target.checked)} className="w-4 h-4 accent-indigo-600 cursor-pointer" />
                  Is Active
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input type="checkbox" checked={form.isPublish} onChange={e=>set('isPublish',e.target.checked)} className="w-4 h-4 accent-indigo-600 cursor-pointer" />
                  Is Publish
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-200/70 dark:border-white/10">
            <Link href="/Dashboard/pages" className={`px-5 py-2 rounded-xl border text-xs sm:text-sm font-semibold no-underline ${
              isDark ? 'border-white/10 text-slate-300 hover:bg-white/5' : 'border-slate-300 text-slate-600 hover:bg-slate-50'
            }`}>
              Cancel
            </Link>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60">
              {saving ? 'Saving...' : 'Save & Close'}
            </button>
          </div>
        </div>
      </form>
      {ToastUI}
    </div>
  );
}
