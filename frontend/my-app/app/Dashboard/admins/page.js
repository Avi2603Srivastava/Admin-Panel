'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  FiUsers,
  FiShield,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiKey,
  FiSearch,
  FiRefreshCw,
  FiX,
  FiAlertCircle,
} from 'react-icons/fi';
import { useDashboard } from '../../components/DashboardContext';
import AdminAvatar from '../../components/AdminAvatar';
import {
  getAdminRoles,
  getAdmins,
  createAdminAccount,
  updateAdminAccount,
  toggleAdminStatus,
  resetAdminPassword,
  deleteAdminAccount,
} from '../../lib/api';

const ROLE_BADGES = {
  superadmin: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
  admin: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
  editor: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  viewer: 'bg-slate-500/15 text-slate-500',
};

export default function AdminsRbacPage() {
  const { admin: currentAdmin, isDark } = useDashboard();

  const [admins, setAdmins] = useState([]);
  const [rolesMeta, setRolesMeta] = useState({ permissions: [], roles: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    role: 'admin',
    permissions: [],
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  const [pwdTarget, setPwdTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const hasAdminsAccess =
    !currentAdmin ||
    currentAdmin.role === 'superadmin' ||
    (Array.isArray(currentAdmin.permissions) && currentAdmin.permissions.includes('admins'));

  const loadData = useCallback(async () => {
    if (!hasAdminsAccess) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [rolesRes, adminsRes] = await Promise.all([
        getAdminRoles(),
        getAdmins({ search, role: roleFilter }),
      ]);
      setRolesMeta(rolesRes.data || { permissions: [], roles: [] });
      setAdmins(Array.isArray(adminsRes.data) ? adminsRes.data : []);
    } catch (err) {
      setError(err.message || 'Failed to load administrators');
    } finally {
      setLoading(false);
    }
  }, [hasAdminsAccess, search, roleFilter]);

  useEffect(() => {
    let active = true;
    if (!hasAdminsAccess) {
      Promise.resolve().then(() => {
        if (active) setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    Promise.all([getAdminRoles(), getAdmins({ search, role: roleFilter })])
      .then(([rolesRes, adminsRes]) => {
        if (!active) return;
        setRolesMeta(rolesRes.data || { permissions: [], roles: [] });
        setAdmins(Array.isArray(adminsRes.data) ? adminsRes.data : []);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load administrators');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hasAdminsAccess, search, roleFilter]);

  const getDefaultsForRole = (roleKey) => {
    const found = (rolesMeta.roles || []).find((r) => r.key === roleKey);
    return found?.defaults ? [...found.defaults] : [];
  };

  const openCreateModal = () => {
    setEditingAdmin(null);
    setForm({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      role: 'editor',
      permissions: getDefaultsForRole('editor'),
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (target) => {
    setEditingAdmin(target);
    setForm({
      firstName: target.firstName || '',
      lastName: target.lastName || '',
      email: target.email || '',
      phone: target.phone || '',
      password: '',
      role: target.role || 'admin',
      permissions: Array.isArray(target.permissions)
        ? [...target.permissions]
        : getDefaultsForRole(target.role || 'admin'),
      isActive: target.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleRoleChange = (nextRole) => {
    setForm((prev) => ({
      ...prev,
      role: nextRole,
      permissions: getDefaultsForRole(nextRole),
    }));
  };

  const togglePermission = (key) => {
    setForm((prev) => {
      const exists = prev.permissions.includes(key);
      return {
        ...prev,
        permissions: exists
          ? prev.permissions.filter((p) => p !== key)
          : [...prev.permissions, key],
      };
    });
  };

  const handleSaveAdmin = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingAdmin) {
        const payload = {
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone,
          role: form.role,
          permissions: form.permissions,
          isActive: form.isActive,
        };
        await updateAdminAccount(editingAdmin._id, payload);
        showToast('Administrator updated');
      } else {
        await createAdminAccount(form);
        showToast('Administrator created');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (target) => {
    try {
      await toggleAdminStatus(target._id);
      showToast(`Account ${target.isActive === false ? 'activated' : 'deactivated'}`);
      await loadData();
    } catch (err) {
      showToast(err.message || 'Status toggle failed');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!pwdTarget) return;
    setSaving(true);
    try {
      await resetAdminPassword(pwdTarget._id, newPassword);
      showToast('Password reset successfully');
      setPwdTarget(null);
      setNewPassword('');
    } catch (err) {
      showToast(err.message || 'Password reset failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (target) => {
    if (!confirm(`Delete administrator "${target.email}"?`)) return;
    try {
      await deleteAdminAccount(target._id);
      showToast('Administrator deleted');
      await loadData();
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

  if (!hasAdminsAccess) {
    return (
      <div className={`rounded-[18px] border p-8 text-center space-y-3 ${cardSurface}`}>
        <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center mx-auto">
          <FiShield className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold m-0">Access Restricted</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto m-0">
          Only Super Admins or accounts granted the Admin Management &amp; RBAC permission can manage administrator roles.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight m-0">Admin Management &amp; RBAC</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 m-0">
            Manage CMS administrator accounts, role hierarchy, and per-module permissions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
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
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-indigo-500/25 cursor-pointer"
          >
            <FiPlus className="w-4 h-4" />
            <span>Add Admin</span>
          </button>
        </div>
      </div>

      {/* Role Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(rolesMeta.roles || []).map((r) => (
          <div key={r.key} className={`rounded-[16px] border p-4 space-y-1.5 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${ROLE_BADGES[r.key] || ROLE_BADGES.admin}`}>
                {r.label}
              </span>
              <span className="text-xs font-bold text-slate-400">{r.defaults?.length || 0} modules</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 m-0 pt-1">{r.description}</p>
          </div>
        ))}
      </div>

      {/* Admin List */}
      <div className={`rounded-[18px] border p-5 space-y-4 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email..."
              className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none ${inputClass}`}
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className={`px-3 py-2 rounded-xl border text-xs outline-none ${inputClass}`}
          >
            <option value="all">All Roles</option>
            <option value="superadmin">Super Admin</option>
            <option value="admin">Administrator</option>
            <option value="editor">Editor</option>
            <option value="viewer">Viewer</option>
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
        ) : admins.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <FiUsers className="w-8 h-8 mx-auto mb-2 opacity-60" />
            <p className="text-sm font-semibold m-0">No administrators found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3">Administrator</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Permissions</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Last Login</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/10 text-xs sm:text-sm">
                {admins.map((item) => (
                  <tr key={item._id}>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <AdminAvatar name={item.name} profileImage={item.profileImage} sizeClass="w-9 h-9" />
                        <div className="min-w-0">
                          <p className="font-semibold m-0 truncate">
                            {item.name}
                            {currentAdmin?.id === item._id && (
                              <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-500">
                                You
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-400 m-0 truncate">{item.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          ROLE_BADGES[item.role] || ROLE_BADGES.admin
                        }`}
                      >
                        {item.role}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-500 dark:text-slate-400">
                      {item.role === 'superadmin'
                        ? 'All modules (Unrestricted)'
                        : `${(item.permissions || []).length} module(s)`}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(item)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                          item.isActive !== false
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-500/15 text-rose-500'
                        }`}
                      >
                        {item.isActive !== false ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-400 whitespace-nowrap">
                      {item.lastLogin ? new Date(item.lastLogin).toLocaleString() : 'Never'}
                    </td>
                    <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-xs font-semibold cursor-pointer"
                      >
                        <FiEdit2 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPwdTarget(item);
                          setNewPassword('');
                        }}
                        className="p-1.5 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 cursor-pointer"
                        title="Reset password"
                      >
                        <FiKey className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-1.5 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 cursor-pointer"
                        title="Delete admin"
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
      </div>

      {/* Create / Edit Admin Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className={`w-full max-w-2xl rounded-2xl border p-6 space-y-4 my-8 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold m-0">
                {editingAdmin ? 'Edit Administrator & Permissions' : 'Create Administrator'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAdmin} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={form.firstName}
                    onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    value={form.lastName}
                    onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {!editingAdmin && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Password *</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={form.password}
                      onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                      placeholder="Minimum 6 characters"
                      className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1">Role</label>
                  <select
                    value={form.role}
                    onChange={(e) => handleRoleChange(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  >
                    {currentAdmin?.role === 'superadmin' && (
                      <option value="superadmin">Super Admin</option>
                    )}
                    <option value="admin">Administrator</option>
                    <option value="editor">Editor</option>
                    <option value="viewer">Viewer (Read-only)</option>
                  </select>
                </div>
              </div>

              {/* Module Permissions Matrix */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold">
                  Module Permissions {form.role === 'superadmin' && '(Super Admin always has full access)'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-xl border border-slate-200 dark:border-white/10">
                  {(rolesMeta.permissions || []).map((perm) => {
                    const checked =
                      form.role === 'superadmin' || form.permissions.includes(perm.key);
                    return (
                      <label
                        key={perm.key}
                        className="flex items-center gap-2 text-xs cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          disabled={form.role === 'superadmin'}
                          checked={checked}
                          onChange={() => togglePermission(perm.key)}
                        />
                        <span>{perm.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                />
                <span>Account Active (can log in)</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingAdmin ? 'Update Admin' : 'Create Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {pwdTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl border p-6 space-y-4 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold m-0">Reset Password</h2>
              <button
                type="button"
                onClick={() => setPwdTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 m-0">
              Set a new password for <span className="font-semibold">{pwdTarget.email}</span>
            </p>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 chars)"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPwdTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Updating...' : 'Reset Password'}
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
