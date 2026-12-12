'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import {
  FiFolder,
  FiUploadCloud,
  FiSearch,
  FiGrid,
  FiList,
  FiCopy,
  FiCheck,
  FiTrash2,
  FiEdit2,
  FiImage,
  FiVideo,
  FiFileText,
  FiRefreshCw,
  FiX,
  FiExternalLink,
  FiAlertCircle,
} from 'react-icons/fi';
import { useDashboard } from '../../components/DashboardContext';
import {
  API_ORIGIN,
  getMediaItems,
  getCmsMediaAssets,
  uploadMediaFile,
  uploadMediaBulk,
  updateMediaItem,
  toggleMediaItem,
  deleteMediaItem,
} from '../../lib/api';

function formatBytes(bytes = 0) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function resolveUrl(url = '') {
  if (!url) return '';
  return url.startsWith('http') ? url : `${API_ORIGIN}${url}`;
}

export default function MediaLibraryPage() {
  const { isDark } = useDashboard();

  const [tab, setTab] = useState('library'); // 'library' | 'cms'
  const [items, setItems] = useState([]);
  const [cmsAssets, setCmsAssets] = useState([]);
  const [summary, setSummary] = useState({ all: 0, image: 0, video: 0, raw: 0, folders: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [resourceType, setResourceType] = useState('all');
  const [folderFilter, setFolderFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [copiedId, setCopiedId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFiles, setUploadFiles] = useState([]);
  const [uploadMeta, setUploadMeta] = useState({
    title: '',
    folder: 'general',
    category: 'General',
    altText: '',
    tags: '',
  });

  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    folder: 'general',
    category: 'General',
    altText: '',
    tags: '',
    isActive: true,
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [toast, setToast] = useState('');

  const fileInputRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMediaItems({
        page,
        limit: 24,
        search,
        resourceType,
        folder: folderFilter,
      });
      setItems(Array.isArray(res.data) ? res.data : []);
      setTotalPages(res.pages || 1);
      if (res.summary) setSummary(res.summary);
    } catch (err) {
      setError(err.message || 'Failed to load media library');
    } finally {
      setLoading(false);
    }
  }, [page, search, resourceType, folderFilter]);

  const loadCmsAssets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getCmsMediaAssets();
      setCmsAssets(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.message || 'Failed to load CMS gallery assets');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (tab === 'library') {
      getMediaItems({
        page,
        limit: 24,
        search,
        resourceType,
        folder: folderFilter,
      })
        .then((res) => {
          if (!active) return;
          setItems(Array.isArray(res.data) ? res.data : []);
          setTotalPages(res.pages || 1);
          setError('');
          if (res.summary) setSummary(res.summary);
        })
        .catch((err) => {
          if (active) setError(err.message || 'Failed to load media library');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      getCmsMediaAssets()
        .then((res) => {
          if (!active) return;
          setCmsAssets(Array.isArray(res.data) ? res.data : []);
          setError('');
        })
        .catch((err) => {
          if (active) setError(err.message || 'Failed to load CMS gallery assets');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
    };
  }, [tab, page, search, resourceType, folderFilter]);

  const handleCopy = async (id, url) => {
    const fullUrl = resolveUrl(url);
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedId(id);
      showToast('Media URL copied to clipboard');
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      showToast('Copy failed');
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadFiles.length) {
      showToast('Please select at least one file');
      return;
    }

    setUploading(true);
    try {
      if (uploadFiles.length === 1) {
        const fd = new FormData();
        fd.append('file', uploadFiles[0]);
        fd.append('title', uploadMeta.title.trim() || uploadFiles[0].name);
        fd.append('folder', uploadMeta.folder.trim() || 'general');
        fd.append('category', uploadMeta.category.trim() || 'General');
        fd.append('altText', uploadMeta.altText.trim());
        fd.append('tags', uploadMeta.tags);
        await uploadMediaFile(fd);
        showToast('File uploaded to Cloudinary');
      } else {
        const fd = new FormData();
        uploadFiles.forEach((f) => fd.append('files', f));
        fd.append('folder', uploadMeta.folder.trim() || 'general');
        fd.append('category', uploadMeta.category.trim() || 'General');
        fd.append('tags', uploadMeta.tags);
        await uploadMediaBulk(fd);
        showToast(`${uploadFiles.length} files uploaded to Cloudinary`);
      }

      setUploadOpen(false);
      setUploadFiles([]);
      setUploadMeta({ title: '', folder: 'general', category: 'General', altText: '', tags: '' });
      setPage(1);
      await loadLibrary();
    } catch (err) {
      showToast(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setEditForm({
      title: item.title || '',
      folder: item.folder || 'general',
      category: item.category || 'General',
      altText: item.altText || '',
      tags: Array.isArray(item.tags) ? item.tags.join(', ') : '',
      isActive: item.isActive !== false,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    try {
      await updateMediaItem(editingItem._id, editForm);
      showToast('Media details updated');
      setEditingItem(null);
      await loadLibrary();
    } catch (err) {
      showToast(err.message || 'Update failed');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleActive = async (item) => {
    try {
      await toggleMediaItem(item._id);
      setItems((prev) =>
        prev.map((m) => (m._id === item._id ? { ...m, isActive: !m.isActive } : m))
      );
      showToast('Status updated');
    } catch (err) {
      showToast(err.message || 'Status update failed');
    }
  };

  const handleDelete = async (item) => {
    if (!confirm(`Delete "${item.title}"? This also deletes the file from Cloudinary.`)) return;
    try {
      await deleteMediaItem(item._id);
      showToast('Media deleted');
      await loadLibrary();
    } catch (err) {
      showToast(err.message || 'Delete failed');
    }
  };

  const cardSurface = isDark
    ? 'bg-slate-900/75 border-white/10 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)]'
    : 'bg-white/90 border-slate-200/80 shadow-[0_10px_30px_-12px_rgba(79,70,229,0.12)]';

  const inputClass = isDark
    ? 'bg-slate-800/75 border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500';

  const renderPreview = (item) => {
    const src = resolveUrl(item.fileUrl);
    if (item.resourceType === 'image' && src) {
      return (
        <img
          src={src}
          alt={item.altText || item.title}
          className="w-full h-40 object-cover bg-slate-100 dark:bg-slate-800"
        />
      );
    }
    if (item.resourceType === 'video') {
      return (
        <div className="w-full h-40 flex flex-col items-center justify-center bg-gradient-to-br from-emerald-500/15 to-teal-500/15 text-emerald-500">
          <FiVideo className="w-9 h-9 mb-1.5" />
          <span className="text-[11px] font-bold uppercase tracking-wider">{item.format || 'Video'}</span>
        </div>
      );
    }
    return (
      <div className="w-full h-40 flex flex-col items-center justify-center bg-gradient-to-br from-indigo-500/15 to-blue-500/15 text-indigo-500">
        <FiFileText className="w-9 h-9 mb-1.5" />
        <span className="text-[11px] font-bold uppercase tracking-wider">
          {item.format || item.fileType?.split('/')[1] || 'File'}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight m-0">Media Library</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 m-0">
            Centralized Cloudinary asset manager for images, videos, and downloadable documents.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => (tab === 'library' ? loadLibrary() : loadCmsAssets())}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
              isDark
                ? 'bg-slate-900 border-white/10 text-slate-200 hover:bg-slate-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm'
            }`}
          >
            <FiRefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-indigo-500/25 hover:brightness-105 cursor-pointer"
          >
            <FiUploadCloud className="w-4 h-4" />
            <span>Upload Media</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Assets', value: summary.all, type: 'all', icon: FiFolder, color: 'from-blue-500 to-indigo-600' },
          { label: 'Images', value: summary.image, type: 'image', icon: FiImage, color: 'from-cyan-500 to-blue-600' },
          { label: 'Videos', value: summary.video, type: 'video', icon: FiVideo, color: 'from-emerald-500 to-teal-600' },
          { label: 'Documents & Files', value: summary.raw, type: 'raw', icon: FiFileText, color: 'from-purple-500 to-fuchsia-600' },
        ].map((card) => {
          const Icon = card.icon;
          const active = tab === 'library' && resourceType === card.type;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => {
                setTab('library');
                setResourceType(card.type);
                setPage(1);
              }}
              className={`text-left rounded-[16px] border p-4 transition-all cursor-pointer ${cardSurface} ${
                active ? 'ring-2 ring-indigo-500' : 'hover:-translate-y-0.5'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} text-white flex items-center justify-center shadow-md`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl font-extrabold m-0">{card.value ?? 0}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{card.label}</div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Tabs + Filter Toolbar */}
      <div className={`rounded-[18px] border p-4 space-y-4 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('library')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                tab === 'library'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Uploaded Media ({summary.all})
            </button>
            <button
              type="button"
              onClick={() => setTab('cms')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                tab === 'cms'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Gallery &amp; Slider Assets
            </button>
          </div>

          {tab === 'library' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search title, tags, alt..."
                  className={`pl-9 pr-3 py-2 rounded-xl border text-xs outline-none w-52 ${inputClass}`}
                />
              </div>

              <select
                value={folderFilter}
                onChange={(e) => {
                  setFolderFilter(e.target.value);
                  setPage(1);
                }}
                className={`px-3 py-2 rounded-xl border text-xs outline-none ${inputClass}`}
              >
                <option value="all">All Folders</option>
                {(summary.folders || []).map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>

              <div className="flex rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`p-2 cursor-pointer ${
                    viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-500'
                  }`}
                  aria-label="Grid view"
                >
                  <FiGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`p-2 cursor-pointer ${
                    viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-500'
                  }`}
                  aria-label="List view"
                >
                  <FiList className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        {error && (
          <div className="p-4 rounded-xl border bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
            <FiAlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-56 rounded-2xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : tab === 'cms' ? (
          cmsAssets.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No Image Gallery or Slider assets found.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {cmsAssets.map((asset) => (
                <div
                  key={asset._id}
                  className={`rounded-2xl border overflow-hidden flex flex-col ${
                    isDark ? 'bg-slate-800/50 border-white/10' : 'bg-white border-slate-200'
                  }`}
                >
                  <img
                    src={resolveUrl(asset.fileUrl)}
                    alt={asset.title}
                    className="w-full h-36 object-cover bg-slate-100 dark:bg-slate-800"
                  />
                  <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold truncate m-0">{asset.title}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                        {asset.source} • {asset.category}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(asset._id, asset.fileUrl)}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-700/70 hover:bg-indigo-600 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedId === asset._id ? <FiCheck className="w-3.5 h-3.5" /> : <FiCopy className="w-3.5 h-3.5" />}
                      <span>{copiedId === asset._id ? 'Copied' : 'Copy URL'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : items.length === 0 ? (
          <div className="py-14 text-center">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto mb-3">
              <FiFolder className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold m-0">No media files found</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
              Upload images, videos, or PDFs directly to Cloudinary.
            </p>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
            >
              Upload First File
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {items.map((item) => (
              <div
                key={item._id}
                className={`rounded-2xl border overflow-hidden flex flex-col transition-all ${
                  isDark ? 'bg-slate-800/50 border-white/10' : 'bg-white border-slate-200'
                }`}
              >
                <div className="relative">
                  {renderPreview(item)}
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-900/75 text-white backdrop-blur-md">
                    {item.folder || 'general'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(item)}
                    className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                      item.isActive !== false
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-500 text-white'
                    }`}
                  >
                    {item.isActive !== false ? 'Active' : 'Hidden'}
                  </button>
                </div>

                <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-bold truncate m-0" title={item.title}>
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0 mt-0.5">
                      {formatBytes(item.fileSize)}
                      {item.width && item.height ? ` • ${item.width}×${item.height}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(item._id, item.fileUrl)}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-slate-100 dark:bg-slate-700/80 hover:bg-indigo-600 hover:text-white text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      {copiedId === item._id ? <FiCheck className="w-3.5 h-3.5" /> : <FiCopy className="w-3.5 h-3.5" />}
                      <span>{copiedId === item._id ? 'Copied' : 'Copy'}</span>
                    </button>
                    <a
                      href={resolveUrl(item.fileUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-700/80 hover:bg-blue-600 hover:text-white text-slate-600 dark:text-slate-200 transition-colors"
                      title="Open file"
                    >
                      <FiExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-700/80 hover:bg-amber-500 hover:text-white text-slate-600 dark:text-slate-200 transition-colors cursor-pointer"
                      title="Edit metadata"
                    >
                      <FiEdit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-600 text-rose-500 hover:text-white transition-colors cursor-pointer"
                      title="Delete"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3">Asset</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Folder</th>
                  <th className="py-2.5 px-3">Size</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/10 text-xs sm:text-sm">
                {items.map((item) => (
                  <tr key={item._id}>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        {item.resourceType === 'image' ? (
                          <img
                            src={resolveUrl(item.fileUrl)}
                            alt={item.title}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-white/10"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-indigo-500/15 text-indigo-500 flex items-center justify-center">
                            <FiFileText className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold m-0 truncate max-w-[220px]">{item.title}</p>
                          <p className="text-[11px] text-slate-400 m-0 truncate max-w-[220px]">{item.altText || item.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 uppercase text-xs">{item.resourceType}</td>
                    <td className="py-3 px-3 text-xs">{item.folder || 'general'}</td>
                    <td className="py-3 px-3 text-xs">{formatBytes(item.fileSize)}</td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(item)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                          item.isActive !== false
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-slate-500/15 text-slate-500'
                        }`}
                      >
                        {item.isActive !== false ? 'Active' : 'Hidden'}
                      </button>
                    </td>
                    <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleCopy(item._id, item.fileUrl)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer"
                      >
                        {copiedId === item._id ? 'Copied' : 'Copy URL'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-xs font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {tab === 'library' && totalPages > 1 && (
          <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <span className="text-xs text-slate-500">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold m-0">Upload Media to Cloudinary</h2>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-indigo-400/50 rounded-2xl p-6 text-center cursor-pointer hover:bg-indigo-500/5 transition-colors"
              >
                <FiUploadCloud className="w-8 h-8 text-indigo-500 mx-auto mb-2" />
                <p className="text-xs sm:text-sm font-semibold m-0">
                  {uploadFiles.length
                    ? `${uploadFiles.length} file(s) selected`
                    : 'Click to select image, video, or document (max 20 files)'}
                </p>
                {uploadFiles.length > 0 && (
                  <p className="text-[11px] text-slate-400 mt-1 m-0 truncate">
                    {uploadFiles.map((f) => f.name).join(', ')}
                  </p>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => setUploadFiles(Array.from(e.target.files || []))}
                />
              </div>

              {uploadFiles.length <= 1 && (
                <div>
                  <label className="block text-xs font-semibold mb-1">Title</label>
                  <input
                    type="text"
                    value={uploadMeta.title}
                    onChange={(e) => setUploadMeta((p) => ({ ...p, title: e.target.value }))}
                    placeholder="Optional title (defaults to filename)"
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Folder</label>
                  <input
                    type="text"
                    value={uploadMeta.folder}
                    onChange={(e) => setUploadMeta((p) => ({ ...p, folder: e.target.value }))}
                    placeholder="general, pages, docs"
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <input
                    type="text"
                    value={uploadMeta.category}
                    onChange={(e) => setUploadMeta((p) => ({ ...p, category: e.target.value }))}
                    placeholder="General"
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Alt Text (SEO)</label>
                  <input
                    type="text"
                    value={uploadMeta.altText}
                    onChange={(e) => setUploadMeta((p) => ({ ...p, altText: e.target.value }))}
                    placeholder="Descriptive alt text"
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={uploadMeta.tags}
                    onChange={(e) => setUploadMeta((p) => ({ ...p, tags: e.target.value }))}
                    placeholder="banner, hero, brochure"
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Metadata Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl border p-6 space-y-4 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold m-0">Edit Media Metadata</h2>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Folder</label>
                  <input
                    type="text"
                    value={editForm.folder}
                    onChange={(e) => setEditForm((p) => ({ ...p, folder: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <input
                    type="text"
                    value={editForm.category}
                    onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Alt Text</label>
                <input
                  type="text"
                  value={editForm.altText}
                  onChange={(e) => setEditForm((p) => ({ ...p, altText: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Tags</label>
                <input
                  type="text"
                  value={editForm.tags}
                  onChange={(e) => setEditForm((p) => ({ ...p, tags: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editForm.isActive}
                  onChange={(e) => setEditForm((p) => ({ ...p, isActive: e.target.checked }))}
                />
                <span>Active / Visible in library</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-2xl border border-white/10">
          {toast}
        </div>
      )}
    </div>
  );
}
