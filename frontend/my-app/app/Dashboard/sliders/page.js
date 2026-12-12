'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useDashboard } from '../../components/DashboardContext';

const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').trim().replace(/\/+$/, '').replace(/\/api$/, '');

function getToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('token') : null;
}

async function apiReq(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API}/api${path}`, {
    headers: {
      'Content-Type': 'application/json',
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

const PER_PAGE = 21;

export default function SlidersListPage() {
  const { isDark } = useDashboard();
  const { showToast, ToastUI } = useToast();
  const [sliders, setSliders]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch]       = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [selected, setSelected]   = useState([]);
  const [currentPage, setCurrentPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await apiReq('/sliders');
      const sorted = (res.data || []).sort((a, b) => (b.sequence||b.order||0) - (a.sequence||a.order||0));
      setSliders(sorted);
    } catch (err) {
      setLoadError(err.message || 'Failed to load sliders');
      showToast('Load failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiReq('/sliders')
      .then((res) => {
        if (!active) return;
        const sorted = (res.data || []).sort((a, b) => (b.sequence||b.order||0) - (a.sequence||a.order||0));
        setSliders(sorted);
        setLoadError('');
      })
      .catch((err) => {
        if (active) {
          setLoadError(err.message || 'Failed to load sliders');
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
    return q ? sliders.filter(s =>
      (s.name||s.title||'').toLowerCase().includes(q) ||
      (s.description||'').toLowerCase().includes(q)
    ) : sliders;
  }, [search, sliders]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated  = filtered.slice((currentPage-1)*PER_PAGE, currentPage*PER_PAGE);

  const toggleSelect = (id) => setSelected(prev => prev.includes(id) ? prev.filter(x=>x!==id) : [...prev,id]);
  const toggleAll    = () => setSelected(selected.length===paginated.length ? [] : paginated.map(s=>s._id||s.id));

  async function handleToggle(slider, field) {
    const id = slider._id || slider.id;
    const newVal = !slider[field];
    setSliders(prev => prev.map(s => (s._id||s.id)===id ? {...s,[field]:newVal} : s));
    try {
      await apiReq(`/sliders/${id}`, { method:'PUT', body: JSON.stringify({[field]:newVal}) });
    } catch(err) {
      setSliders(prev => prev.map(s => (s._id||s.id)===id ? {...s,[field]:!newVal} : s));
      showToast('Update failed: '+err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this slider?')) return;
    try {
      await apiReq(`/sliders/${id}`, { method:'DELETE' });
      setSliders(prev => prev.filter(s=>(s._id||s.id)!==id));
      showToast('Deleted!');
    } catch(err) { showToast('Delete failed: '+err.message); }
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
          <h1 className="text-xl font-extrabold tracking-tight m-0">Home Page Sliders</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">Manage homepage hero slider banners and display order.</p>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">⌂ Home Page Sliders</span>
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
          <div className={`flex items-center rounded-xl border overflow-hidden ${isDark ? 'bg-slate-800/80 border-white/10' : 'bg-white border-slate-300'}`}>
            {showSearch && (
              <input
                autoFocus
                className="bg-transparent outline-none px-3 py-1.5 text-xs sm:text-sm w-48 sm:w-56"
                placeholder="Search sliders..."
                value={search}
                onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
              />
            )}
            <button type="button" onClick={()=>{setShowSearch(v=>!v);if(showSearch)setSearch('');}} aria-label="Toggle search"
              className="px-3 py-2 text-slate-500 hover:text-indigo-500 cursor-pointer">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <button type="button" onClick={()=>setCurrentPage(p=>Math.max(1,p-1))} disabled={currentPage===1}
                className="w-7 h-7 rounded-full border border-slate-300 dark:border-white/15 flex items-center justify-center disabled:opacity-40 cursor-pointer">‹</button>
              <span>{filtered.length===0?'0':`${(currentPage-1)*PER_PAGE+1} to ${Math.min(currentPage*PER_PAGE,filtered.length)}`} of {filtered.length}</span>
              <button type="button" onClick={()=>setCurrentPage(p=>Math.min(totalPages,p+1))} disabled={currentPage===totalPages||totalPages===0}
                className="w-7 h-7 rounded-full border border-slate-300 dark:border-white/15 flex items-center justify-center disabled:opacity-40 cursor-pointer">›</button>
            </div>
            <Link href="/Dashboard/sliders/add" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold no-underline">
              <span>+</span> Add Sliders
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className={`border-b text-xs font-semibold uppercase tracking-wider ${theadClass}`}>
                <th className="p-3 w-10 text-center"><input type="checkbox" checked={paginated.length>0&&selected.length===paginated.length} onChange={toggleAll}/></th>
                <th className="p-3 text-center">Sr No.</th>
                <th className="p-3 text-left">Name</th>
                <th className="p-3 text-left">Description</th>
                <th className="p-3 text-center">Sequence</th>
                <th className="p-3 text-center">Publish</th>
                <th className="p-3 text-center">Active</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="p-10 text-center text-xs sm:text-sm text-slate-400">Loading sliders...</td></tr>
              ) : paginated.length===0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-400">
                    <div className="text-4xl mb-2">🖼️</div>
                    <div className="font-bold text-sm text-slate-600 dark:text-slate-200 mb-1">No sliders yet</div>
                    <div className="text-xs">Click &quot;+ Add Sliders&quot; to create one.</div>
                  </td>
                </tr>
              ) : paginated.map((slider, idx) => {
                const id  = slider._id || slider.id;
                const srNo = (currentPage-1)*PER_PAGE + idx + 1;
                return (
                  <tr key={id} className={`border-b text-xs sm:text-sm ${rowClass}`}>
                    <td className="p-3 text-center"><input type="checkbox" checked={selected.includes(id)} onChange={()=>toggleSelect(id)}/></td>
                    <td className="p-3 text-center font-semibold text-indigo-500">{srNo}</td>
                    <td className="p-3 font-medium">{slider.name||slider.title||'—'}</td>
                    <td className="p-3 text-xs text-slate-500 dark:text-slate-400 max-w-[220px] truncate">
                      {slider.description ? slider.description.replace(/<[^>]+>/g,'').substring(0,60) : '—'}
                    </td>
                    <td className="p-3 text-center">{slider.sequence ?? slider.order ?? '—'}</td>
                    <td className="p-3 text-center">
                      <Toggle on={!!slider.isPublish||!!slider.publish} onChange={()=>handleToggle(slider,'isPublish')}/>
                    </td>
                    <td className="p-3 text-center">
                      <Toggle on={!!slider.isActive||!!slider.active} onChange={()=>handleToggle(slider,'isActive')}/>
                    </td>
                    <td className="p-3 text-center whitespace-nowrap">
                      <Link href={`/Dashboard/sliders/${id}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs no-underline mr-1.5"
                        title="Edit">✏</Link>
                      <button type="button" onClick={()=>handleDelete(id)}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs cursor-pointer"
                        title="Delete">🗑</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {ToastUI}
    </div>
  );
}
