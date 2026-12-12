'use client';

import { useEffect, useState } from 'react';
import { useDashboard } from '../../components/DashboardContext';

const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').trim().replace(/\/+$/, '').replace(/\/api$/, '');

function getToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('token') : null;
}

// ─── API helpers ──────────────────────────────────────────────────────────────
async function fetchTree() {
  const token = getToken();
  const r = await fetch(`${API}/api/menu`, {
    headers: { ...(token && { Authorization: `Bearer ${token}` }) },
  });
  const j = await r.json();
  if (!r.ok || !j.success) throw new Error(j.message || 'Failed to load menus');
  return j.data;
}

async function createItem(body) {
  const token = getToken();
  const r = await fetch(`${API}/api/menu`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok || !j.success) throw new Error(j.message || 'Create failed');
  return j.data;
}

async function updateItem(id, body) {
  const token = getToken();
  const r = await fetch(`${API}/api/menu/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok || !j.success) throw new Error(j.message || 'Update failed');
  return j.data;
}

async function deleteItem(id) {
  const token = getToken();
  const r = await fetch(`${API}/api/menu/${id}`, {
    method: 'DELETE',
    headers: { ...(token && { Authorization: `Bearer ${token}` }) },
  });
  const j = await r.json();
  if (!r.ok || !j.success) throw new Error(j.message || 'Delete failed');
  return j;
}

function buildDropdownOptions(tree, depth = 0) {
  let opts = [];
  for (const node of tree) {
    if (depth < 2) {
      const indent = '　'.repeat(depth);
      opts.push({ _id: node._id, label: indent + node.name, depth });
    }
    if (node.children?.length) {
      opts = opts.concat(buildDropdownOptions(node.children, depth + 1));
    }
  }
  return opts;
}

function MenuTreeNode({ node, onEdit, onDelete, depth = 0 }) {
  const bgColors = ['bg-emerald-700', 'bg-emerald-600', 'bg-emerald-500'];
  const bgClass = node.isHighlighted ? 'bg-rose-600' : bgColors[Math.min(depth, 2)];

  return (
    <div>
      <div
        style={{ marginLeft: depth * 18 }}
        className={`flex items-center justify-between ${bgClass} text-white mb-1.5 px-3 py-2 rounded-lg shadow-sm`}
      >
        <span className={`text-xs sm:text-sm truncate ${depth === 0 ? 'font-semibold' : 'font-normal'}`}>
          {node.name}
        </span>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={() => onEdit(node)}
            title="Edit"
            className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white text-xs cursor-pointer"
          >
            ✏
          </button>
          <button
            type="button"
            onClick={() => onDelete(node._id)}
            title="Delete"
            className="px-2 py-0.5 rounded bg-white/15 hover:bg-rose-700 text-white text-xs cursor-pointer"
          >
            🗑
          </button>
        </div>
      </div>

      {node.children?.map((child) => (
        <MenuTreeNode key={child._id} node={child} onEdit={onEdit} onDelete={onDelete} depth={depth + 1} />
      ))}
    </div>
  );
}

function useToastSimple() {
  const [msg, setMsg] = useState('');
  const [show, setShow] = useState(false);
  function showToast(m) {
    setMsg(m);
    setShow(true);
    setTimeout(() => setShow(false), 2600);
  }
  const ToastUI = show ? (
    <div className="fixed bottom-6 right-6 bg-slate-900 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm shadow-xl border border-white/10 z-50">
      {msg}
    </div>
  ) : null;
  return { showToast, ToastUI };
}

export default function ManageMenuPage() {
  const { isDark } = useDashboard();
  const { showToast, ToastUI } = useToastSimple();

  const [tree, setTree] = useState([]);
  const [dropOpts, setDropOpts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [menuName, setMenuName] = useState('');
  const [selectMenu, setSelectMenu] = useState('');
  const [sequence, setSequence] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [link, setLink] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [isActive, setIsActive] = useState(true);
  const [isPublish, setIsPublish] = useState(true);

  async function loadData() {
    setLoading(true);
    setLoadError('');
    try {
      const treeData = await fetchTree();
      setTree(treeData);
      setDropOpts(buildDropdownOptions(treeData));
    } catch (err) {
      setLoadError(err.message || 'Failed to load menus');
      showToast('Load failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchTree()
      .then((treeData) => {
        if (!active) return;
        setTree(treeData);
        setDropOpts(buildDropdownOptions(treeData));
        setLoadError('');
      })
      .catch((err) => {
        if (active) {
          setLoadError(err.message || 'Failed to load menus');
          showToast('Load failed: ' + err.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  function resetForm() {
    setEditingId(null);
    setMenuName('');
    setSelectMenu('');
    setSequence('');
    setCustomUrl('');
    setLink('');
    setAttachment(null);
    setIsActive(true);
    setIsPublish(true);
  }

  function handleEdit(node) {
    setEditingId(node._id);
    setMenuName(node.name || '');
    setSelectMenu(node.parent || '');
    setSequence(node.sequence ?? node.position ?? '');
    setCustomUrl(node.customUrl || '');
    setLink(node.link || '');
    setIsActive(!!node.isActive);
    setIsPublish(!!node.isPublish);
    setAttachment(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!menuName.trim()) { showToast('Menu Name is required'); return; }
    if (sequence === '' || Number.isNaN(Number(sequence)) || Number(sequence) < 0) {
      showToast('Valid Sequence number (0 or higher) is required');
      return;
    }
    if (editingId && selectMenu === editingId) {
      showToast('A menu item cannot be its own parent');
      return;
    }

    setSaving(true);
    try {
      const body = {
        name: menuName.trim(),
        parent: selectMenu || null,
        sequence: Number(sequence),
        customUrl: customUrl.trim(),
        link: link.trim(),
        isActive: Boolean(isActive),
        isPublish: Boolean(isPublish),
      };

      if (editingId) {
        await updateItem(editingId, body);
        showToast('Updated successfully!');
      } else {
        await createItem(body);
        showToast('Added successfully!');
      }
      resetForm();
      await loadData();
    } catch (err) {
      showToast(err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Are you sure you want to delete this menu and its sub-items?')) return;
    try {
      await deleteItem(id);
      showToast('Menu Deleted Successfully');
      await loadData();
    } catch (error) {
      showToast(error.message);
    }
  }

  const cardSurface = isDark
    ? 'bg-slate-900/75 border-white/10 text-slate-100'
    : 'bg-white/95 border-slate-200/90 text-slate-900 shadow-sm';
  const headerSurface = isDark
    ? 'bg-slate-800/80 border-white/10 text-slate-100'
    : 'bg-slate-100 border-slate-200 text-slate-800';
  const inputClass = isDark
    ? 'bg-slate-800/75 border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500';

  return (
    <div className="space-y-5">
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 ${cardSurface}`}>
        <div>
          <h1 className="text-xl font-extrabold tracking-tight m-0">Manage Menus</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">
            Organize website navigation hierarchy up to 3 levels deep.
          </p>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">⌂ Manage Menus</span>
      </div>

      {loadError && (
        <div role="alert" className="rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 p-4 flex items-center justify-between gap-3 text-xs sm:text-sm">
          <span>{loadError}</span>
          <button type="button" onClick={loadData} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer">
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* LEFT: FORM */}
        <div className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
          <div className={`px-5 py-3 border-b text-sm font-bold ${headerSurface}`}>
            {editingId ? 'Edit Menu Item' : 'Add Menu Item'}
          </div>
          <form onSubmit={handleSave} className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:items-center">
              <label className="text-xs font-semibold text-rose-500 sm:text-right sm:pr-2">* Menu Name</label>
              <input
                className={`sm:col-span-2 w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                placeholder="Please Enter Menu Name"
                value={menuName}
                onChange={e => setMenuName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:items-center">
              <label className="text-xs font-semibold sm:text-right sm:pr-2">Parent Menu</label>
              <select
                className={`sm:col-span-2 w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                value={selectMenu}
                onChange={e => setSelectMenu(e.target.value)}
              >
                <option value="">-- Root Level --</option>
                {dropOpts.map(opt => (
                  <option key={opt._id} value={opt._id}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:items-center">
              <label className="text-xs font-semibold text-rose-500 sm:text-right sm:pr-2">* Sequence</label>
              <input
                className={`sm:col-span-2 w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                type="number"
                placeholder="Please Enter Sequence"
                value={sequence}
                onChange={e => setSequence(e.target.value)}
                min="0"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:items-center">
              <label className="text-xs font-semibold sm:text-right sm:pr-2">Custom Url</label>
              <input
                className={`sm:col-span-2 w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                placeholder="e.g. about-us"
                value={customUrl}
                onChange={e => setCustomUrl(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:items-center">
              <label className="text-xs font-semibold sm:text-right sm:pr-2">Link</label>
              <input
                className={`sm:col-span-2 w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                placeholder="Optional external/internal link"
                value={link}
                onChange={e => setLink(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:items-center">
              <label className="text-xs font-semibold sm:text-right sm:pr-2">Attachment</label>
              <div className={`sm:col-span-2 flex rounded-xl border overflow-hidden ${inputClass}`}>
                <span className="flex-1 px-3 py-2 text-xs text-slate-400 truncate">
                  {attachment ? attachment.name : 'No file selected'}
                </span>
                <label className="bg-pink-600 hover:bg-pink-500 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap">
                  Choose File
                  <input type="file" className="hidden" onChange={e => setAttachment(e.target.files?.[0] || null)} />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:items-center pt-1">
              <span className="text-xs font-semibold sm:text-right sm:pr-2">Status</span>
              <div className="sm:col-span-2 flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 accent-indigo-600 cursor-pointer"
                  />
                  Is Active
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublish}
                    onChange={(e) => setIsPublish(e.target.checked)}
                    className="w-4 h-4 accent-indigo-600 cursor-pointer"
                  />
                  Is Publish
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className={`px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                    isDark ? 'border-white/10 text-slate-300 hover:bg-white/5' : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Update Menu' : 'Save Menu'}
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT: TREE */}
        <div className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
          <div className={`px-5 py-3 border-b text-sm font-bold ${headerSurface}`}>
            Menu Hierarchy
          </div>
          <div className="p-4 max-h-[650px] overflow-y-auto">
            {loading ? (
              <div className="space-y-2.5 py-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-9 rounded-lg bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
                ))}
              </div>
            ) : tree.length === 0 ? (
              <p className="text-slate-400 text-xs sm:text-sm py-10 text-center">
                No menu items yet. Add one from the form panel.
              </p>
            ) : (
              tree.map(node => (
                <MenuTreeNode
                  key={node._id}
                  node={node}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  depth={0}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {ToastUI}
    </div>
  );
}
