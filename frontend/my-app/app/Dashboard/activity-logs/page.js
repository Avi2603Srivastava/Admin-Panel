'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  FiClock,
  FiRefreshCw,
  FiAlertCircle,
  FiActivity,
  FiSearch,
  FiTrash2,
} from 'react-icons/fi';
import { useDashboard } from '../../components/DashboardContext';
import { getRecentActivities, deleteActivityLog } from '../../lib/api';

const ACTION_BADGES = {
  create: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  update: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  delete: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
  toggle: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  login: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
  upload: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400',
  reply: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
  info: 'bg-slate-500/15 text-slate-500',
};

export default function ActivityLogsPage() {
  const { admin, isDark } = useDashboard();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterOptions, setFilterOptions] = useState({ modules: [], actions: [] });

  const canDelete = admin?.role === 'superadmin' || admin?.role === 'admin';

  const loadActivities = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      setError('');
      try {
        const res = await getRecentActivities(20, targetPage, {
          search,
          module: moduleFilter,
          action: actionFilter,
          startDate,
          endDate,
        });
        setItems(Array.isArray(res?.data) ? res.data : []);
        setTotalPages(res?.pages || 1);
        setTotalCount(res?.total || 0);
        setPage(res?.page || targetPage);
        if (res?.filters) {
          setFilterOptions({
            modules: res.filters.modules || [],
            actions: res.filters.actions || [],
          });
        }
      } catch (err) {
        setItems([]);
        setError(err.message || 'Failed to load activity logs.');
      } finally {
        setLoading(false);
      }
    },
    [page, search, moduleFilter, actionFilter, startDate, endDate]
  );

  useEffect(() => {
    let active = true;
    getRecentActivities(20, page, {
      search,
      module: moduleFilter,
      action: actionFilter,
      startDate,
      endDate,
    })
      .then((res) => {
        if (!active) return;
        setItems(Array.isArray(res?.data) ? res.data : []);
        setTotalPages(res?.pages || 1);
        setTotalCount(res?.total || 0);
        setError('');
        if (res?.filters) {
          setFilterOptions({
            modules: res.filters.modules || [],
            actions: res.filters.actions || [],
          });
        }
      })
      .catch((err) => {
        if (!active) return;
        setItems([]);
        setError(err.message || 'Failed to load activity logs.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, moduleFilter, actionFilter, startDate, endDate]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this activity log entry?')) return;
    try {
      await deleteActivityLog(id);
      await loadActivities(page);
    } catch (err) {
      setError(err.message || 'Failed to delete log entry');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setModuleFilter('all');
    setActionFilter('all');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const cardSurface = isDark
    ? 'bg-slate-900/70 border-white/10 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)]'
    : 'bg-white/90 border-white/90 shadow-[0_10px_30px_-12px_rgba(79,70,229,0.12)]';

  const inputClass = isDark
    ? 'bg-slate-800/75 border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight m-0">Activity Logs</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 m-0">
            Audit trail of administrator logins and CMS operations ({totalCount} total records).
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadActivities(page)}
          disabled={loading}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
            isDark
              ? 'bg-slate-900/70 border-white/10 text-slate-200 hover:bg-slate-800'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm'
          }`}
        >
          <FiRefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className={`rounded-[18px] border p-4 backdrop-blur-xl ${cardSurface}`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
          <div className="relative lg:col-span-2">
            <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, admin, module..."
              className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none ${inputClass}`}
            />
          </div>

          <select
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value);
              setPage(1);
            }}
            className={`px-3 py-2 rounded-xl border text-xs outline-none ${inputClass}`}
          >
            <option value="all">All Modules</option>
            {filterOptions.modules.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            className={`px-3 py-2 rounded-xl border text-xs outline-none ${inputClass}`}
          >
            <option value="all">All Actions</option>
            {filterOptions.actions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            aria-label="Start date"
            className={`px-3 py-2 rounded-xl border text-xs outline-none ${inputClass}`}
          />

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              aria-label="End date"
              className={`flex-1 px-3 py-2 rounded-xl border text-xs outline-none ${inputClass}`}
            />
            {(search || moduleFilter !== 'all' || actionFilter !== 'all' || startDate || endDate) && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-2.5 py-2 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-xs font-semibold cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Logs List */}
      <div className={`rounded-[18px] border backdrop-blur-xl overflow-hidden ${cardSurface}`}>
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-12 rounded-xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-6 flex items-center justify-between gap-4 text-rose-600 dark:text-rose-400">
            <div className="flex items-center gap-2.5 text-sm">
              <FiAlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => loadActivities(page)}
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto mb-3">
              <FiClock className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold m-0">No matching activity logs</h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 m-0">
              CMS actions and login events will be recorded here automatically.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-200/70 dark:divide-white/10">
              {items.map((item) => {
                const actionKey = (item.action || 'info').toLowerCase();
                return (
                  <div
                    key={item._id}
                    className="px-6 py-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center flex-shrink-0">
                        <FiActivity className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold m-0 truncate">
                            {item.title}
                            {item.description ? ` — ${item.description}` : ''}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              ACTION_BADGES[actionKey] || ACTION_BADGES.info
                            }`}
                          >
                            {item.action || 'info'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">
                          Module: {item.module || item.category || 'CMS'} • Admin: {item.adminName || '—'}
                          {item.adminEmail ? ` (${item.adminEmail})` : ''}
                          {item.ipAddress ? ` • IP: ${item.ipAddress}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-xs text-slate-400 whitespace-nowrap">
                        {new Date(item.date || item.createdAt).toLocaleString()}
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(item._id)}
                          className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                          title="Delete log entry"
                        >
                          <FiTrash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="px-6 py-3 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => loadActivities(page - 1)}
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
                  onClick={() => loadActivities(page + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
