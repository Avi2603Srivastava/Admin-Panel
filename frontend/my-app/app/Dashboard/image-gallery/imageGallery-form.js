'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useDashboard } from '../../components/DashboardContext';

const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').trim().replace(/\/+$/, '').replace(/\/api$/, '');
function getToken() { return typeof window !== 'undefined' ? localStorage.getItem('token') : null; }

async function apiReq(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const res = await fetch(`${API}/api${path}`, {
    headers: { ...(!isFormData && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }), ...options.headers },
    ...options,
  });
  const data = await res.json();
  if (!res.ok || data.success === false) throw new Error(data.message || 'Request failed');
  return data;
}

function useToast() {
  const [msg, setMsg] = useState(''); const [show, setShow] = useState(false);
  function showToast(m) { setMsg(m); setShow(true); setTimeout(() => setShow(false), 2600); }
  const ToastUI = show ? (
    <div className="fixed bottom-6 right-6 bg-slate-900 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm shadow-xl border border-white/10 z-50">{msg}</div>
  ) : null;
  return { showToast, ToastUI };
}

export default function ImageGalleryForm({ mode, id }) {
  const router = useRouter();
  const { isDark } = useDashboard();
  const { showToast, ToastUI } = useToast();

  const [saving, setSaving]   = useState(false);
  const [loading, setLoading] = useState(mode === 'edit');

  const [image, setImage]           = useState(null);
  const [existingImage, setExistingImage] = useState('');
  const [imagePreview, setImagePreview]   = useState('');

  const [bulkFiles, setBulkFiles]   = useState([]);
  const [bulkPreviews, setBulkPreviews] = useState([]);
  const [uploadMode, setUploadMode] = useState('single');
  const [bulkSaving, setBulkSaving] = useState(false);

  const [form, setForm] = useState({
    title: '', category: '', isActive: false, isPublish: false,
  });

  function set(field, val) { setForm(prev => ({ ...prev, [field]: val })); }

  function handleImageChange(e) {
    const file = e.target.files?.[0];
    setImage(file || null);
    if (file) setImagePreview(URL.createObjectURL(file));
  }

  function handleBulkChange(e) {
    const files = Array.from(e.target.files || []);
    setBulkFiles(files);
    setBulkPreviews(files.map(f => ({ name: f.name, url: URL.createObjectURL(f) })));
  }

  useEffect(() => {
    if (mode !== 'edit' || !id) return;
    apiReq(`/image-gallery/${id}`)
      .then(res => {
        const d = res.data || {};
        setForm({ title: d.title||'', category: d.category||'', isActive: !!d.isActive||!!d.active, isPublish: !!d.isPublish||!!d.publish });
        setExistingImage(d.imageUrl || '');
      })
      .catch(err => showToast('Load failed: ' + err.message))
      .finally(() => setLoading(false));
  }, [mode, id]);

  async function handleSave(e) {
    e.preventDefault();
    if (!form.title.trim())        { showToast('Title is required');  return; }
    if (mode === 'add' && !image)  { showToast('Image is required');  return; }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title',     form.title.trim());
      fd.append('category',  form.category.trim() || 'General');
      fd.append('isActive',  form.isActive);
      fd.append('isPublish', form.isPublish);
      if (image) fd.append('image', image);

      if (mode === 'edit') {
        await apiReq(`/image-gallery/${id}`, { method:'PUT', body:fd });
        showToast('Updated successfully!');
      } else {
        await apiReq('/image-gallery', { method:'POST', body:fd });
        showToast('Saved successfully!');
      }
      setTimeout(() => router.push('/Dashboard/image-gallery'), 1000);
    } catch(err) {
      showToast(err.message || 'Something went wrong');
    } finally { setSaving(false); }
  }

  async function handleBulkSave() {
    if (!bulkFiles.length) { showToast('Please select images'); return; }
    setBulkSaving(true);
    try {
      const fd = new FormData();
      bulkFiles.forEach(f => fd.append('images', f));
      fd.append('category', form.category.trim() || 'General');
      await apiReq('/image-gallery/bulk', { method:'POST', body:fd });
      showToast(`${bulkFiles.length} images uploaded!`);
      setTimeout(() => router.push('/Dashboard/image-gallery'), 1000);
    } catch(err) {
      showToast(err.message || 'Bulk upload failed');
    } finally { setBulkSaving(false); }
  }

  const cardSurface = isDark
    ? 'bg-slate-900/75 border-white/10 text-slate-100'
    : 'bg-white/95 border-slate-200/90 text-slate-900 shadow-sm';
  const inputClass = isDark
    ? 'bg-slate-800/75 border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500';

  if (loading) return <div className="p-10 text-center text-xs sm:text-sm text-slate-400">Loading image...</div>;

  return (
    <div className="space-y-5">
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 ${cardSurface}`}>
        <h1 className="text-lg sm:text-xl font-extrabold tracking-tight m-0">
          {mode==='edit' ? 'Edit Image' : 'Add Image'}
        </h1>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          ⌂ <Link href="/Dashboard/image-gallery" className="hover:underline no-underline text-inherit">Image Gallery</Link> / Detail
        </span>
      </div>

      <div className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
        <div className="bg-rose-600 px-5 py-3 text-white text-sm font-bold">Image Gallery</div>

        <div className="p-4 sm:p-6 md:px-10 space-y-5">
          {mode === 'add' && (
            <div className="inline-flex rounded-xl border border-slate-300 dark:border-white/10 overflow-hidden">
              {['single','bulk'].map(m => (
                <button key={m} type="button" onClick={()=>setUploadMode(m)}
                  className={`px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer ${uploadMode===m ? 'bg-rose-600 text-white' : isDark ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-600'}`}>
                  {m === 'single' ? '📷 Single Upload' : '📦 Bulk Upload (max 20)'}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {uploadMode === 'single' && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">Title {mode==='add'&&<span className="text-rose-500">*</span>}</label>
                <input className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`} placeholder="Please Enter Title" value={form.title} onChange={e=>set('title',e.target.value)}/>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold mb-1.5">Category</label>
              <input className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`} placeholder="e.g. Events, Sports (default: General)" value={form.category} onChange={e=>set('category',e.target.value)}/>
            </div>
          </div>

          {uploadMode === 'single' && (
            <form onSubmit={handleSave} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Image (jpg,jpeg,png,webp,svg) {mode==='add'&&<span className="text-rose-500">*</span>}</label>
                <div className={`flex rounded-xl border overflow-hidden ${inputClass}`}>
                  <span className="flex-1 px-3 py-2 text-xs text-slate-400 truncate">
                    {image ? image.name : existingImage ? '(current image)' : 'No file selected'}
                  </span>
                  <label className="bg-pink-600 hover:bg-pink-500 text-white px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap">
                    Choose File
                    <input type="file" accept=".jpg,.jpeg,.png,.webp,.svg" className="hidden" onChange={handleImageChange}/>
                  </label>
                </div>
                {(imagePreview || existingImage) && (
                  <img src={imagePreview || (existingImage.startsWith('http') ? existingImage : `${API}${existingImage}`)}
                    alt="preview" className="mt-2.5 h-24 rounded-lg border border-slate-200 dark:border-white/10 object-cover"/>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input type="checkbox" checked={form.isActive} onChange={e=>set('isActive',e.target.checked)} className="w-4 h-4 accent-indigo-600 cursor-pointer"/>
                  Is Active
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input type="checkbox" checked={form.isPublish} onChange={e=>set('isPublish',e.target.checked)} className="w-4 h-4 accent-indigo-600 cursor-pointer"/>
                  Is Publish
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-200/70 dark:border-white/10">
                <Link href="/Dashboard/image-gallery" className={`px-5 py-2 rounded-xl border text-xs sm:text-sm font-semibold no-underline ${
                  isDark ? 'border-white/10 text-slate-300 hover:bg-white/5' : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                }`}>Cancel</Link>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60">
                  {saving ? 'Saving...' : 'Save & Close'}
                </button>
              </div>
            </form>
          )}

          {uploadMode === 'bulk' && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Select Images (max 20) <span className="text-rose-500">*</span></label>
                <div className={`flex rounded-xl border overflow-hidden ${inputClass}`}>
                  <span className="flex-1 px-3 py-2 text-xs text-slate-400 truncate">
                    {bulkFiles.length ? `${bulkFiles.length} file(s) selected` : 'No files selected'}
                  </span>
                  <label className="bg-pink-600 hover:bg-pink-500 text-white px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap">
                    Choose Files
                    <input type="file" accept=".jpg,.jpeg,.png,.webp,.svg" multiple className="hidden" onChange={handleBulkChange}/>
                  </label>
                </div>
              </div>

              {bulkPreviews.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-3">
                  {bulkPreviews.map((p,i) => (
                    <div key={i}>
                      <img src={p.url} alt={p.name} className="w-full h-20 object-cover rounded-lg border border-slate-200 dark:border-white/10"/>
                      <div className="text-[10px] text-slate-400 mt-1 truncate">{p.name}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-200/70 dark:border-white/10">
                <Link href="/Dashboard/image-gallery" className={`px-5 py-2 rounded-xl border text-xs sm:text-sm font-semibold no-underline ${
                  isDark ? 'border-white/10 text-slate-300 hover:bg-white/5' : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                }`}>Cancel</Link>
                <button type="button" onClick={handleBulkSave} disabled={bulkSaving}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60">
                  {bulkSaving ? `Uploading ${bulkFiles.length} images...` : `Upload ${bulkFiles.length || 0} Images`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {ToastUI}
    </div>
  );
}
