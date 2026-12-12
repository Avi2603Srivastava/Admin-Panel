'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useDashboard } from '../../components/DashboardContext';

const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').trim().replace(/\/+$/, '').replace(/\/api$/, '');
function getToken() { return typeof window !== 'undefined' ? localStorage.getItem('token') : null; }

async function apiReq(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API}/api${path}`, {
    headers: { 'Content-Type':'application/json', ...(token && { Authorization:`Bearer ${token}` }), ...options.headers },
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

function Toggle({ on, onChange }) {
  return (
    <button
      type="button"
      onClick={onChange}
      aria-pressed={on}
      className={`w-11 h-6 rounded-full relative transition-colors cursor-pointer ${on ? 'bg-emerald-500' : 'bg-slate-400/50'}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

const PER_PAGE = 15;

export default function ImageGalleryListPage() {
  const { isDark } = useDashboard();
  const { showToast, ToastUI } = useToast();
  const [items, setItems]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch]     = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState('table');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await apiReq('/image-gallery');
      setItems(res.data || []);
    } catch(err) {
      setLoadError(err.message || 'Failed to load images');
      showToast('Load failed: ' + err.message);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    let active = true;
    apiReq('/image-gallery')
      .then((res) => {
        if (active) {
          setItems(res.data || []);
          setLoadError('');
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(err.message || 'Failed to load images');
          showToast('Load failed: ' + err.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return q ? items.filter(i => (i.title||'').toLowerCase().includes(q) || (i.category||'').toLowerCase().includes(q)) : items;
  }, [search, items]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated  = filtered.slice((currentPage-1)*PER_PAGE, currentPage*PER_PAGE);

  async function handleToggle(item, field) {
    const id = item._id || item.id;
    const newVal = !item[field];
    setItems(prev => prev.map(i => (i._id||i.id)===id ? {...i,[field]:newVal} : i));
    try { await apiReq(`/image-gallery/${id}`, { method:'PUT', body:JSON.stringify({[field]:newVal}) }); }
    catch(err) {
      setItems(prev => prev.map(i => (i._id||i.id)===id ? {...i,[field]:!newVal} : i));
      showToast('Update failed: '+err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this image?')) return;
    try { await apiReq(`/image-gallery/${id}`, { method:'DELETE' }); setItems(prev => prev.filter(i=>(i._id||i.id)!==id)); showToast('Deleted!'); }
    catch(err) { showToast('Delete failed: '+err.message); }
  }

  const cardSurface = isDark
    ? 'bg-slate-900/75 border-white/10 text-slate-100'
    : 'bg-white/95 border-slate-200/90 text-slate-900 shadow-sm';
  const theadClass = isDark
    ? 'bg-slate-800/90 text-slate-300 border-white/10'
    : 'bg-slate-100 text-slate-600 border-slate-200';
  const rowClass = isDark
    ? 'border-white/5 hover:bg-white/[0.03]'
    : 'border-slate-100 hover:bg-slate-50/70';

  return (
    <div className="space-y-5">
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 ${cardSurface}`}>
        <div>
          <h1 className="text-xl font-extrabold tracking-tight m-0">Image Gallery</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">Manage gallery images stored on Cloudinary.</p>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">⌂ Image Gallery</span>
      </div>

      {loadError && (
        <div role="alert" className="rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 p-4 flex items-center justify-between gap-3 text-xs sm:text-sm">
          <span>{loadError}</span>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer">
            Retry
          </button>
        </div>
      )}

      <div className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-slate-200/70 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            <div className={`flex items-center rounded-xl border overflow-hidden ${isDark ? 'bg-slate-800/80 border-white/10' : 'bg-white border-slate-300'}`}>
              {showSearch && <input autoFocus className="bg-transparent outline-none px-3 py-1.5 text-xs sm:text-sm w-48 sm:w-56" placeholder="Search by title or category..." value={search} onChange={e=>{setSearch(e.target.value);setCurrentPage(1);}}/>}
              <button type="button" onClick={()=>{setShowSearch(v=>!v);if(showSearch)setSearch('');}} aria-label="Toggle search" className="px-3 py-2 text-slate-500 hover:text-indigo-500 cursor-pointer">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              </button>
            </div>

            <div className="flex rounded-xl border border-slate-300 dark:border-white/10 overflow-hidden">
              {[['table','☰'],['grid','⊞']].map(([m,icon]) => (
                <button key={m} type="button" onClick={()=>setViewMode(m)}
                  className={`px-3 py-1.5 text-sm cursor-pointer ${viewMode===m ? 'bg-rose-600 text-white' : isDark ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-600'}`}>
                  {icon}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <button type="button" onClick={()=>setCurrentPage(p=>Math.max(1,p-1))} disabled={currentPage===1} className="w-7 h-7 rounded-full border border-slate-300 dark:border-white/15 flex items-center justify-center disabled:opacity-40 cursor-pointer">‹</button>
              <span>{filtered.length===0?'0':`${(currentPage-1)*PER_PAGE+1} to ${Math.min(currentPage*PER_PAGE,filtered.length)}`} of {filtered.length}</span>
              <button type="button" onClick={()=>setCurrentPage(p=>Math.min(totalPages,p+1))} disabled={currentPage===totalPages||totalPages===0} className="w-7 h-7 rounded-full border border-slate-300 dark:border-white/15 flex items-center justify-center disabled:opacity-40 cursor-pointer">›</button>
            </div>
            <Link href="/Dashboard/image-gallery/add" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold no-underline">
              <span>+</span> Add Image
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs sm:text-sm text-slate-400">Loading images...</div>
        ) : paginated.length===0 ? (
          <div className="p-12 text-center text-slate-400">
            <div className="text-4xl mb-2">🖼️</div>
            <div className="font-bold text-sm text-slate-600 dark:text-slate-200 mb-1">No images yet</div>
            <div className="text-xs">Click &quot;+ Add Image&quot; to upload.</div>
          </div>
        ) : viewMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className={`border-b text-xs font-semibold uppercase tracking-wider ${theadClass}`}>
                  <th className="p-3 text-center">Sr No.</th>
                  <th className="p-3 text-center">Image</th>
                  <th className="p-3 text-left">Title</th>
                  <th className="p-3 text-center">Category</th>
                  <th className="p-3 text-center">Publish</th>
                  <th className="p-3 text-center">Active</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((item, idx) => {
                  const id  = item._id || item.id;
                  const src = item.imageUrl ? (item.imageUrl.startsWith('http') ? item.imageUrl : `${API}${item.imageUrl}`) : null;
                  return (
                    <tr key={id} className={`border-b text-xs sm:text-sm ${rowClass}`}>
                      <td className="p-3 text-center font-semibold text-indigo-500">{(currentPage-1)*PER_PAGE+idx+1}</td>
                      <td className="p-3 text-center">
                        {src ? <img src={src} alt="" className="w-16 h-12 object-cover rounded-md border border-slate-200 dark:border-white/10 inline-block"/> : <span className="text-slate-400 text-xs">No image</span>}
                      </td>
                      <td className="p-3 font-medium">{item.title||'—'}</td>
                      <td className="p-3 text-center"><span className="bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 px-2.5 py-0.5 rounded-full text-xs font-semibold">{item.category||'General'}</span></td>
                      <td className="p-3 text-center"><Toggle on={!!item.isPublish||!!item.publish} onChange={()=>handleToggle(item,'isPublish')}/></td>
                      <td className="p-3 text-center"><Toggle on={!!item.isActive||!!item.active}  onChange={()=>handleToggle(item,'isActive')}/></td>
                      <td className="p-3 text-center whitespace-nowrap">
                        <Link href={`/Dashboard/image-gallery/${id}`} className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs no-underline mr-1.5" title="Edit">✏</Link>
                        <button type="button" onClick={()=>handleDelete(id)} className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs cursor-pointer" title="Delete">🗑</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {paginated.map(item => {
              const id  = item._id || item.id;
              const src = item.imageUrl ? (item.imageUrl.startsWith('http') ? item.imageUrl : `${API}${item.imageUrl}`) : null;
              return (
                <div key={id} className={`border rounded-xl overflow-hidden ${isDark ? 'bg-slate-800/70 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                  {src ? <img src={src} alt={item.title} className="w-full h-32 object-cover"/> : <div className="w-full h-32 bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs text-slate-400">No image</div>}
                  <div className="p-3">
                    <div className="text-xs font-semibold truncate mb-0.5">{item.title||'Untitled'}</div>
                    <div className="text-[11px] text-slate-400 mb-2.5">{item.category||'General'}</div>
                    <div className="flex gap-2">
                      <Link href={`/Dashboard/image-gallery/${id}`} className="flex-1 py-1 rounded-lg bg-blue-600 text-white text-xs text-center no-underline">Edit</Link>
                      <button type="button" onClick={()=>handleDelete(id)} className="flex-1 py-1 rounded-lg bg-rose-600 text-white text-xs cursor-pointer">Del</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {ToastUI}
    </div>
  );
}
