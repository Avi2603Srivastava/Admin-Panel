'use client';

import { useState, useEffect } from 'react';
import {
  FiLock,
  FiShield,
  FiCheckCircle,
  FiAlertCircle,
  FiSun,
  FiMoon,
  FiGlobe,
  FiUploadCloud,
  FiUser,
  FiPhone,
  FiShare2,
  FiTool,
} from 'react-icons/fi';
import { useDashboard } from '../../components/DashboardContext';
import AdminAvatar from '../../components/AdminAvatar';
import {
  changePassword,
  updateAuthProfile,
  getWebsiteSettings,
  updateWebsiteSettings,
  uploadWebsiteAsset,
} from '../../lib/api';

const EMPTY_SETTINGS = {
  siteName: '',
  tagline: '',
  logoUrl: '',
  faviconUrl: '',
  contactEmail: '',
  supportEmail: '',
  phone: '',
  alternatePhone: '',
  address: '',
  googleMapsUrl: '',
  footerText: '',
  copyrightText: '',
  maintenanceMode: false,
  maintenanceMessage: '',
  analyticsId: '',
  headerScripts: '',
  footerScripts: '',
  socialLinks: {
    facebook: '',
    twitter: '',
    instagram: '',
    linkedin: '',
    youtube: '',
    whatsapp: '',
  },
};

export default function SettingsPage() {
  const { admin, adminLoading, refreshAdmin, isDark, toggleTheme } = useDashboard();
  const [activeTab, setActiveTab] = useState('account'); // 'account' | 'website'

  // Profile Edit state (synced from admin)
  const [profileForm, setProfileForm] = useState(null);
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [profilePreview, setProfilePreview] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  // Account & Password state (preserved from original)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Website Settings state
  const [siteSettings, setSiteSettings] = useState(EMPTY_SETTINGS);
  const [siteLoading, setSiteLoading] = useState(false);
  const [siteSaving, setSiteSaving] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState('');
  const [siteError, setSiteError] = useState('');
  const [siteSuccess, setSiteSuccess] = useState('');

  const displayName =
    admin?.name || [admin?.firstName, admin?.lastName].filter(Boolean).join(' ').trim();

  const canAccessWebsiteSettings =
    !admin ||
    admin.role === 'superadmin' ||
    !Array.isArray(admin.permissions) ||
    admin.permissions.includes('settings');

  useEffect(() => {
    if (activeTab !== 'website' || !canAccessWebsiteSettings) return;
    let active = true;
    getWebsiteSettings()
      .then((res) => {
        if (!active) return;
        const d = res.data || {};
        setSiteSettings({
          ...EMPTY_SETTINGS,
          ...d,
          socialLinks: { ...EMPTY_SETTINGS.socialLinks, ...(d.socialLinks || {}) },
        });
        setSiteError('');
      })
      .catch((err) => {
        if (active) setSiteError(err.message || 'Failed to load website settings');
      })
      .finally(() => {
        if (active) setSiteLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, canAccessWebsiteSettings]);

  const cardSurface = isDark
    ? 'bg-slate-900/70 border-white/10 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)]'
    : 'bg-white/90 border-white/90 shadow-[0_10px_30px_-12px_rgba(79,70,229,0.12)]';

  const inputClass = isDark
    ? 'bg-slate-800/70 border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500';

  const currentProfile = profileForm || {
    firstName: admin?.firstName || '',
    lastName: admin?.lastName || '',
    phone: admin?.phone || '',
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    if (!currentProfile.firstName.trim() || !currentProfile.lastName.trim()) {
      setProfileError('First name and last name are required.');
      return;
    }

    setProfileSaving(true);
    try {
      const fd = new FormData();
      fd.append('firstName', currentProfile.firstName.trim());
      fd.append('lastName', currentProfile.lastName.trim());
      fd.append('phone', (currentProfile.phone || '').trim());
      if (profileImageFile) {
        fd.append('profileImage', profileImageFile);
      }

      await updateAuthProfile(fd);
      await refreshAdmin();
      setProfileImageFile(null);
      setProfilePreview('');
      setProfileForm(null);
      setProfileSuccess('Profile updated successfully.');
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleRemoveProfileImage = async () => {
    setProfileError('');
    setProfileSuccess('');
    setProfileSaving(true);
    try {
      await updateAuthProfile({ removeProfileImage: true });
      await refreshAdmin();
      setProfileImageFile(null);
      setProfilePreview('');
      setProfileSuccess('Profile image removed.');
    } catch (err) {
      setProfileError(err.message || 'Failed to remove profile image.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await changePassword({ currentPassword, newPassword });
      setSuccess(res.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.message || 'Failed to update password.');
    } finally {
      setSaving(false);
    }
  };

  const handleWebsiteSave = async (e) => {
    e.preventDefault();
    setSiteError('');
    setSiteSuccess('');
    setSiteSaving(true);
    try {
      const res = await updateWebsiteSettings(siteSettings);
      const d = res.data || {};
      setSiteSettings({
        ...EMPTY_SETTINGS,
        ...d,
        socialLinks: { ...EMPTY_SETTINGS.socialLinks, ...(d.socialLinks || {}) },
      });
      setSiteSuccess('Website settings saved successfully.');
    } catch (err) {
      setSiteError(err.message || 'Failed to save website settings.');
    } finally {
      setSiteSaving(false);
    }
  };

  const handleAssetUpload = async (field, file) => {
    if (!file) return;
    setUploadingAsset(field);
    setSiteError('');
    setSiteSuccess('');
    try {
      const fd = new FormData();
      fd.append('field', field);
      fd.append('file', file);
      const res = await uploadWebsiteAsset(fd);
      const d = res.data || {};
      setSiteSettings((prev) => ({
        ...prev,
        logoUrl: d.logoUrl ?? prev.logoUrl,
        faviconUrl: d.faviconUrl ?? prev.faviconUrl,
      }));
      setSiteSuccess(`${field === 'logo' ? 'Logo' : 'Favicon'} uploaded to Cloudinary.`);
    } catch (err) {
      setSiteError(err.message || 'Asset upload failed.');
    } finally {
      setUploadingAsset('');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight m-0">Settings</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 m-0">
            Manage your administrator profile, security preferences, and global website configuration.
          </p>
        </div>

        <div className="flex items-center gap-2 p-1 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-slate-900/70">
          <button
            type="button"
            onClick={() => setActiveTab('account')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'account'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <FiUser className="w-3.5 h-3.5" />
            <span>Account &amp; Security</span>
          </button>

          {canAccessWebsiteSettings && (
            <button
              type="button"
              onClick={() => {
                setSiteLoading(true);
                setActiveTab('website');
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'website'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <FiGlobe className="w-3.5 h-3.5" />
              <span>Website Settings</span>
            </button>
          )}
        </div>
      </div>

      {activeTab === 'account' ? (
        <>
          {/* Admin Profile Overview Card */}
          <div className={`rounded-[18px] border p-6 backdrop-blur-xl ${cardSurface}`}>
            {adminLoading ? (
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
                <div className="space-y-2 flex-1">
                  <div className="h-5 w-44 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
                  <div className="h-3.5 w-56 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <AdminAvatar
                    name={displayName}
                    profileImage={admin?.profileImage}
                    sizeClass="w-16 h-16"
                    textClass="text-lg"
                  />
                  <div>
                    <h2 className="text-lg font-bold m-0">{displayName || 'Administrator'}</h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 m-0 mt-0.5">
                      {admin?.email || '—'}
                    </p>
                    <span className="inline-flex items-center gap-1.5 mt-2 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                      <FiShield className="w-3 h-3" />
                      {admin?.role || 'admin'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={toggleTheme}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-slate-800 border-white/10 text-slate-200 hover:bg-slate-700'
                      : 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200/70'
                  }`}
                >
                  {isDark ? <FiSun className="w-4 h-4 text-amber-400" /> : <FiMoon className="w-4 h-4 text-indigo-600" />}
                  <span>{isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Edit Profile & Avatar Card */}
          <div className={`rounded-[18px] border p-6 backdrop-blur-xl ${cardSurface}`}>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <FiUser className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold m-0">Profile Information &amp; Avatar</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
                  Update your display name, contact number, and Cloudinary profile photo.
                </p>
              </div>
            </div>

            {profileError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl border bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs sm:text-sm flex items-center gap-2"
              >
                <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            {profileSuccess && (
              <div
                role="status"
                className="mb-4 p-3 rounded-xl border bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm flex items-center gap-2"
              >
                <FiCheckCircle className="w-4 h-4 flex-shrink-0" />
                <span>{profileSuccess}</span>
              </div>
            )}

            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="flex flex-wrap items-center gap-4 pb-2">
                <AdminAvatar
                  name={displayName}
                  profileImage={profilePreview || admin?.profileImage}
                  sizeClass="w-16 h-16"
                  textClass="text-lg"
                />
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-xs font-semibold cursor-pointer hover:bg-indigo-500/25 transition-colors">
                    <FiUploadCloud className="w-4 h-4" />
                    <span>{profileImageFile ? profileImageFile.name : 'Upload New Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        setProfileImageFile(f);
                        setProfilePreview(URL.createObjectURL(f));
                      }}
                    />
                  </label>
                  {(admin?.profileImage || profilePreview) && (
                    <button
                      type="button"
                      onClick={handleRemoveProfileImage}
                      disabled={profileSaving}
                      className="px-3.5 py-2 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="profileFirstName" className="block text-xs font-semibold mb-1.5">
                    First Name
                  </label>
                  <input
                    id="profileFirstName"
                    type="text"
                    required
                    value={currentProfile.firstName}
                    onChange={(e) => setProfileForm({ ...currentProfile, firstName: e.target.value })}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors ${inputClass}`}
                  />
                </div>
                <div>
                  <label htmlFor="profileLastName" className="block text-xs font-semibold mb-1.5">
                    Last Name
                  </label>
                  <input
                    id="profileLastName"
                    type="text"
                    required
                    value={currentProfile.lastName}
                    onChange={(e) => setProfileForm({ ...currentProfile, lastName: e.target.value })}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors ${inputClass}`}
                  />
                </div>
                <div>
                  <label htmlFor="profilePhone" className="block text-xs font-semibold mb-1.5">
                    Phone Number
                  </label>
                  <input
                    id="profilePhone"
                    type="tel"
                    value={currentProfile.phone}
                    onChange={(e) => setProfileForm({ ...currentProfile, phone: e.target.value })}
                    placeholder="Optional"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors ${inputClass}`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={profileSaving}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-indigo-500/25 hover:brightness-105 transition-all cursor-pointer disabled:opacity-60"
              >
                {profileSaving ? 'Saving Profile...' : 'Save Profile'}
              </button>
            </form>
          </div>

          {/* Change Password Card */}
          <div className={`rounded-[18px] border p-6 backdrop-blur-xl ${cardSurface}`}>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <FiLock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold m-0">Change Password</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
                  Update your CMS administrator password.
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl border bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs sm:text-sm flex items-center gap-2"
              >
                <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div
                role="status"
                className="mb-4 p-3 rounded-xl border bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm flex items-center gap-2"
              >
                <FiCheckCircle className="w-4 h-4 flex-shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
              <div>
                <label htmlFor="currentPassword" className="block text-xs font-semibold mb-1.5">
                  Current Password
                </label>
                <input
                  id="currentPassword"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="newPassword" className="block text-xs font-semibold mb-1.5">
                  New Password
                </label>
                <input
                  id="newPassword"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-xs font-semibold mb-1.5">
                  Confirm New Password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors ${inputClass}`}
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-indigo-500/25 hover:brightness-105 transition-all cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </>
      ) : (
        <form onSubmit={handleWebsiteSave} className="space-y-6">
          {siteError && (
            <div className="p-3.5 rounded-xl border bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs sm:text-sm flex items-center gap-2">
              <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{siteError}</span>
            </div>
          )}

          {siteSuccess && (
            <div className="p-3.5 rounded-xl border bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm flex items-center gap-2">
              <FiCheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{siteSuccess}</span>
            </div>
          )}

          {siteLoading ? (
            <div className={`rounded-[18px] border p-6 space-y-4 ${cardSurface}`}>
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-10 rounded-xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              {/* General & Branding */}
              <div className={`rounded-[18px] border p-6 space-y-4 ${cardSurface}`}>
                <div className="flex items-center gap-2.5">
                  <FiGlobe className="w-4 h-4 text-indigo-500" />
                  <h2 className="text-base font-bold m-0">General &amp; Branding</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Site Name</label>
                    <input
                      type="text"
                      value={siteSettings.siteName}
                      onChange={(e) => setSiteSettings((p) => ({ ...p, siteName: e.target.value }))}
                      placeholder="CMS Pro Website"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Tagline</label>
                    <input
                      type="text"
                      value={siteSettings.tagline}
                      onChange={(e) => setSiteSettings((p) => ({ ...p, tagline: e.target.value }))}
                      placeholder="Empowering digital content"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                    />
                  </div>
                </div>

                {/* Logo & Favicon uploads */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold">Website Logo</label>
                    <div className="flex items-center gap-3">
                      {siteSettings.logoUrl ? (
                        <img
                          src={siteSettings.logoUrl}
                          alt="Site logo"
                          className="w-12 h-12 rounded-xl object-contain border border-slate-200 dark:border-white/10 bg-white p-1"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs text-slate-400">
                          Logo
                        </div>
                      )}
                      <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-xs font-semibold cursor-pointer">
                        <FiUploadCloud className="w-4 h-4" />
                        <span>{uploadingAsset === 'logo' ? 'Uploading...' : 'Upload Logo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleAssetUpload('logo', e.target.files?.[0])}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold">Favicon</label>
                    <div className="flex items-center gap-3">
                      {siteSettings.faviconUrl ? (
                        <img
                          src={siteSettings.faviconUrl}
                          alt="Favicon"
                          className="w-12 h-12 rounded-xl object-contain border border-slate-200 dark:border-white/10 bg-white p-1"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs text-slate-400">
                          Icon
                        </div>
                      )}
                      <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-xs font-semibold cursor-pointer">
                        <FiUploadCloud className="w-4 h-4" />
                        <span>{uploadingAsset === 'favicon' ? 'Uploading...' : 'Upload Favicon'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleAssetUpload('favicon', e.target.files?.[0])}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Footer Description</label>
                    <input
                      type="text"
                      value={siteSettings.footerText}
                      onChange={(e) => setSiteSettings((p) => ({ ...p, footerText: e.target.value }))}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Copyright Text</label>
                    <input
                      type="text"
                      value={siteSettings.copyrightText}
                      onChange={(e) => setSiteSettings((p) => ({ ...p, copyrightText: e.target.value }))}
                      placeholder="© 2026 All rights reserved."
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                    />
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className={`rounded-[18px] border p-6 space-y-4 ${cardSurface}`}>
                <div className="flex items-center gap-2.5">
                  <FiPhone className="w-4 h-4 text-emerald-500" />
                  <h2 className="text-base font-bold m-0">Contact &amp; Address</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Primary Contact Email</label>
                    <input
                      type="email"
                      value={siteSettings.contactEmail}
                      onChange={(e) => setSiteSettings((p) => ({ ...p, contactEmail: e.target.value }))}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Support Email</label>
                    <input
                      type="email"
                      value={siteSettings.supportEmail}
                      onChange={(e) => setSiteSettings((p) => ({ ...p, supportEmail: e.target.value }))}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Phone Number</label>
                    <input
                      type="text"
                      value={siteSettings.phone}
                      onChange={(e) => setSiteSettings((p) => ({ ...p, phone: e.target.value }))}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Alternate Phone</label>
                    <input
                      type="text"
                      value={siteSettings.alternatePhone}
                      onChange={(e) => setSiteSettings((p) => ({ ...p, alternatePhone: e.target.value }))}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Physical Address</label>
                    <input
                      type="text"
                      value={siteSettings.address}
                      onChange={(e) => setSiteSettings((p) => ({ ...p, address: e.target.value }))}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Google Maps Embed / Link</label>
                    <input
                      type="text"
                      value={siteSettings.googleMapsUrl}
                      onChange={(e) => setSiteSettings((p) => ({ ...p, googleMapsUrl: e.target.value }))}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                    />
                  </div>
                </div>
              </div>

              {/* Social Links */}
              <div className={`rounded-[18px] border p-6 space-y-4 ${cardSurface}`}>
                <div className="flex items-center gap-2.5">
                  <FiShare2 className="w-4 h-4 text-blue-500" />
                  <h2 className="text-base font-bold m-0">Social Media Links</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {['facebook', 'twitter', 'instagram', 'linkedin', 'youtube', 'whatsapp'].map((net) => (
                    <div key={net}>
                      <label className="block text-xs font-semibold mb-1.5 capitalize">{net}</label>
                      <input
                        type="text"
                        value={siteSettings.socialLinks?.[net] || ''}
                        onChange={(e) =>
                          setSiteSettings((p) => ({
                            ...p,
                            socialLinks: { ...(p.socialLinks || {}), [net]: e.target.value },
                          }))
                        }
                        placeholder={`https://${net}.com/...`}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Maintenance & Analytics */}
              <div className={`rounded-[18px] border p-6 space-y-4 ${cardSurface}`}>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <FiTool className="w-4 h-4 text-amber-500" />
                    <h2 className="text-base font-bold m-0">Maintenance Mode &amp; Integrations</h2>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(siteSettings.maintenanceMode)}
                      onChange={(e) =>
                        setSiteSettings((p) => ({ ...p, maintenanceMode: e.target.checked }))
                      }
                    />
                    <span>Enable Maintenance Mode</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Maintenance Notice</label>
                    <input
                      type="text"
                      value={siteSettings.maintenanceMessage}
                      onChange={(e) =>
                        setSiteSettings((p) => ({ ...p, maintenanceMessage: e.target.value }))
                      }
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Google Analytics / GTM ID</label>
                    <input
                      type="text"
                      value={siteSettings.analyticsId}
                      onChange={(e) =>
                        setSiteSettings((p) => ({ ...p, analyticsId: e.target.value }))
                      }
                      placeholder="G-XXXXXXXXXX"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Header Scripts</label>
                    <textarea
                      rows={3}
                      value={siteSettings.headerScripts}
                      onChange={(e) =>
                        setSiteSettings((p) => ({ ...p, headerScripts: e.target.value }))
                      }
                      placeholder="Optional <head> snippets..."
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono outline-none ${inputClass}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Footer Scripts</label>
                    <textarea
                      rows={3}
                      value={siteSettings.footerScripts}
                      onChange={(e) =>
                        setSiteSettings((p) => ({ ...p, footerScripts: e.target.value }))
                      }
                      placeholder="Optional </body> snippets..."
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono outline-none ${inputClass}`}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={siteSaving}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-indigo-500/25 hover:brightness-105 cursor-pointer disabled:opacity-60"
                >
                  {siteSaving ? 'Saving Settings...' : 'Save Website Settings'}
                </button>
              </div>
            </>
          )}
        </form>
      )}
    </div>
  );
}
