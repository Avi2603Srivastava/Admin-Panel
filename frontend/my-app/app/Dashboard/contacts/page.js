'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  FiMail,
  FiSearch,
  FiRefreshCw,
  FiTrash2,
  FiEye,
  FiSend,
  FiDownload,
  FiPlus,
  FiX,
  FiAlertCircle,
} from 'react-icons/fi';
import { useDashboard } from '../../components/DashboardContext';
import {
  getContacts,
  submitPublicContact,
  updateContactStatus,
  replyToContact,
  deleteContact,
} from '../../lib/api';

const STATUS_BADGES = {
  new: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  in_progress: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  resolved: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  archived: 'bg-slate-500/15 text-slate-500',
};

const PRIORITY_BADGES = {
  high: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
  medium: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
  low: 'bg-slate-500/15 text-slate-500',
};

export default function ContactsPage() {
  const { isDark } = useDashboard();
  const [contacts, setContacts] = useState([]);
  const [counts, setCounts] = useState({ all: 0, new: 0, in_progress: 0, resolved: 0, archived: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState('');
  const [replyText, setReplyText] = useState('');
  const [saving, setSaving] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newInquiry, setNewInquiry] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
    priority: 'medium',
  });
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadContacts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getContacts({
        page,
        limit: 20,
        search,
        status: statusFilter,
        priority: priorityFilter,
      });
      setContacts(Array.isArray(res.data) ? res.data : []);
      setTotalPages(res.pages || 1);
      if (res.counts) setCounts(res.counts);
    } catch (err) {
      setError(err.message || 'Failed to load contact inquiries');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, priorityFilter]);

  useEffect(() => {
    let active = true;
    getContacts({
      page,
      limit: 20,
      search,
      status: statusFilter,
      priority: priorityFilter,
    })
      .then((res) => {
        if (!active) return;
        setContacts(Array.isArray(res.data) ? res.data : []);
        setTotalPages(res.pages || 1);
        setError('');
        if (res.counts) setCounts(res.counts);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load contact inquiries');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, statusFilter, priorityFilter]);

  const openDetail = (item) => {
    setSelected(item);
    setNotes(item.notes || '');
    setReplyText(item.replyMessage || '');
  };

  const handleStatusUpdate = async (id, patch) => {
    setSaving(true);
    try {
      const res = await updateContactStatus(id, patch);
      setSelected(res.data);
      showToast('Inquiry updated');
      await loadContacts();
    } catch (err) {
      showToast(err.message || 'Failed to update inquiry');
    } finally {
      setSaving(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setSaving(true);
    try {
      const res = await replyToContact(selected._id, { replyMessage: replyText });
      setSelected(res.data);
      showToast(res.emailSent ? 'Reply emailed and saved!' : res.emailNotice || 'Reply saved in CMS');
      await loadContacts();
    } catch (err) {
      showToast(err.message || 'Reply failed');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateInquiry = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await submitPublicContact({ ...newInquiry, source: 'admin-entry' });
      showToast('Contact inquiry recorded');
      setCreateOpen(false);
      setNewInquiry({ name: '', email: '', phone: '', subject: '', message: '', priority: 'medium' });
      setPage(1);
      await loadContacts();
    } catch (err) {
      showToast(err.message || 'Failed to create inquiry');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this contact inquiry?')) return;
    try {
      await deleteContact(id);
      if (selected?._id === id) setSelected(null);
      showToast('Inquiry deleted');
      await loadContacts();
    } catch (err) {
      showToast(err.message || 'Delete failed');
    }
  };

  const handleExportCsv = () => {
    const header = ['Name', 'Email', 'Phone', 'Subject', 'Status', 'Priority', 'Message', 'Created At'];
    const rows = contacts.map((c) =>
      [c.name, c.email, c.phone || '', c.subject, c.status, c.priority, (c.message || '').replace(/\n/g, ' '), c.createdAt]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `contacts-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cardSurface = isDark
    ? 'bg-slate-900/75 border-white/10 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)]'
    : 'bg-white/90 border-slate-200/80 shadow-[0_10px_30px_-12px_rgba(79,70,229,0.12)]';

  const inputClass = isDark
    ? 'bg-slate-800/75 border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight m-0">Contact Management</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 m-0">
            Review visitor inquiries, track resolution status, record notes, and send replies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!contacts.length}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50 ${
              isDark
                ? 'bg-slate-900 border-white/10 text-slate-200 hover:bg-slate-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm'
            }`}
          >
            <FiDownload className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={loadContacts}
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
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-indigo-500/25 cursor-pointer"
          >
            <FiPlus className="w-4 h-4" />
            <span>Add Inquiry</span>
          </button>
        </div>
      </div>

      {/* Status Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `All (${counts.all || 0})` },
          { key: 'new', label: `New (${counts.new || 0})` },
          { key: 'in_progress', label: `In Progress (${counts.in_progress || 0})` },
          { key: 'resolved', label: `Resolved (${counts.resolved || 0})` },
          { key: 'archived', label: `Archived (${counts.archived || 0})` },
        ].map((st) => (
          <button
            key={st.key}
            type="button"
            onClick={() => {
              setStatusFilter(st.key);
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              statusFilter === st.key
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : isDark
                ? 'bg-slate-900/75 border border-white/10 text-slate-300'
                : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* Main Table Card */}
      <div className={`rounded-[18px] border p-5 space-y-4 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search sender, email, subject..."
              className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none ${inputClass}`}
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className={`px-3 py-2 rounded-xl border text-xs outline-none ${inputClass}`}
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
        </div>

        {error && (
          <div className="p-4 rounded-xl border bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
            <FiAlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 rounded-xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : contacts.length === 0 ? (
          <div className="py-14 text-center">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto mb-3">
              <FiMail className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold m-0">No contact inquiries yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 m-0">
              Visitor submissions from `POST /api/contacts` or manually logged inquiries will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3">Sender</th>
                  <th className="py-2.5 px-3">Subject &amp; Message</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/10 text-xs sm:text-sm">
                {contacts.map((c) => (
                  <tr key={c._id}>
                    <td className="py-3 px-3">
                      <p className="font-semibold m-0">{c.name}</p>
                      <p className="text-[11px] text-slate-400 m-0">{c.email}</p>
                      {c.phone && <p className="text-[11px] text-slate-400 m-0">{c.phone}</p>}
                    </td>
                    <td className="py-3 px-3 max-w-xs">
                      <p className="font-semibold m-0 truncate">{c.subject}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0 truncate">
                        {c.message}
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          PRIORITY_BADGES[c.priority] || PRIORITY_BADGES.medium
                        }`}
                      >
                        {c.priority}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          STATUS_BADGES[c.status] || STATUS_BADGES.new
                        }`}
                      >
                        {c.status?.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-400 whitespace-nowrap">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openDetail(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        <FiEye className="w-3.5 h-3.5" /> View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c._id)}
                        className="p-1.5 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                        title="Delete"
                      >
                        <FiTrash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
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

      {/* Inquiry Detail & Reply Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className={`w-full max-w-2xl rounded-2xl border p-6 space-y-5 my-8 ${cardSurface}`}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold m-0">{selected.subject}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 m-0">
                  From <span className="font-semibold">{selected.name}</span> ({selected.email})
                  {selected.phone ? ` • ${selected.phone}` : ''} • {new Date(selected.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 text-sm leading-relaxed whitespace-pre-wrap">
              {selected.message}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select
                  value={selected.status}
                  disabled={saving}
                  onChange={(e) => handleStatusUpdate(selected._id, { status: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                >
                  <option value="new">New</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Priority</label>
                <select
                  value={selected.priority}
                  disabled={saving}
                  onChange={(e) => handleStatusUpdate(selected._id, { priority: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Internal Admin Notes</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add internal follow-up notes..."
                  className={`flex-1 px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleStatusUpdate(selected._id, { notes })}
                  className="px-4 py-2 rounded-xl bg-slate-800 dark:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Save Notes
                </button>
              </div>
            </div>

            <form onSubmit={handleSendReply} className="space-y-2.5 pt-2 border-t border-slate-200/70 dark:border-white/10">
              <label className="block text-xs font-semibold">
                Reply to {selected.name}
                {selected.repliedAt && (
                  <span className="ml-2 font-normal text-emerald-500">
                    (Last replied {new Date(selected.repliedAt).toLocaleString()})
                  </span>
                )}
              </label>
              <textarea
                rows={3}
                required
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write your response..."
                className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <FiSend className="w-3.5 h-3.5" />
                  <span>{saving ? 'Sending...' : 'Send & Resolve'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Inquiry Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold m-0">Record Contact Inquiry</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInquiry} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Name *</label>
                  <input
                    type="text"
                    required
                    value={newInquiry.name}
                    onChange={(e) => setNewInquiry((p) => ({ ...p, name: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={newInquiry.email}
                    onChange={(e) => setNewInquiry((p) => ({ ...p, email: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Phone</label>
                  <input
                    type="text"
                    value={newInquiry.phone}
                    onChange={(e) => setNewInquiry((p) => ({ ...p, phone: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Priority</label>
                  <select
                    value={newInquiry.priority}
                    onChange={(e) => setNewInquiry((p) => ({ ...p, priority: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Subject</label>
                <input
                  type="text"
                  value={newInquiry.subject}
                  onChange={(e) => setNewInquiry((p) => ({ ...p, subject: e.target.value }))}
                  placeholder="Admission Inquiry, Support, etc."
                  className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Message *</label>
                <textarea
                  rows={3}
                  required
                  value={newInquiry.message}
                  onChange={(e) => setNewInquiry((p) => ({ ...p, message: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Inquiry'}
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
