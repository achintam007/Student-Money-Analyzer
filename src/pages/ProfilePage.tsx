import React, { useRef, useState } from 'react';
import { Camera, Check, Lock, LogOut, Mail, Trash2, User } from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';

export const ProfilePage: React.FC = () => {
  const {
    settings,
    authMode,
    updateSettings,
    uploadProfileAvatar,
    removeProfileAvatar,
    changeCredentials,
    signOutUser,
  } = useFinanceStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState(settings.profileName);
  const [collegeName, setCollegeName] = useState(settings.collegeName);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);

  const [newEmail, setNewEmail] = useState(settings.profileEmail);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [credError, setCredError] = useState('');
  const [credSaved, setCredSaved] = useState('');

  const handlePhotoSelect = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Select an image file (PNG, JPG, WebP).');
      return;
    }
    setPhotoError('');
    setPhotoUploading(true);
    try {
      await uploadProfileAvatar(file);
    } catch (err: any) {
      setPhotoError(err?.message || 'Upload failed.');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      profileName: fullName.trim() || settings.profileName,
      collegeName: collegeName.trim(),
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 1800);
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setCredError('');
    setCredSaved('');
    if (!currentPassword) {
      setCredError('Enter your current password.');
      return;
    }
    const res = await changeCredentials({
      currentPassword,
      newEmail: newEmail.trim() !== settings.profileEmail ? newEmail.trim() : undefined,
      newPassword: newPassword || undefined,
    });
    if (!res.ok) {
      setCredError(res.error || 'Could not update credentials.');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setCredSaved('Updated.');
    setTimeout(() => setCredSaved(''), 2500);
  };

  const initials = settings.profileName
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'ST';

  return (
    <div className="max-w-3xl space-y-5">
      {/* Avatar & Name */}
      <section className="card-surface p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {settings.avatarUrl ? (
                <img
                  src={settings.avatarUrl}
                  alt={settings.profileName}
                  className="w-20 h-20 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xl font-bold">
                  {initials}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={photoUploading}
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center shadow cursor-pointer"
                title="Change photo"
              >
                <Camera className="w-4 h-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePhotoSelect(e.target.files)}
              />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {settings.profileName}
              </h2>
              <p className="text-xs font-mono text-slate-400">{settings.profileEmail}</p>
              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={photoUploading}
                  className="btn-secondary py-1 px-2.5 text-xs"
                >
                  {photoUploading ? 'Uploading...' : 'Upload Photo'}
                </button>
                {settings.avatarUrl && (
                  <button
                    type="button"
                    onClick={() => removeProfileAvatar()}
                    className="btn-secondary py-1 px-2.5 text-xs text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
              {photoError && <p className="text-xs text-rose-500 mt-1">{photoError}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
              {authMode === 'supabase' ? 'Supabase Cloud' : 'Local Account'}
            </span>
            <button
              type="button"
              onClick={() => signOutUser()}
              className="btn-secondary py-1.5 px-3 text-xs text-rose-500"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-base !pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">College / University</label>
              <input
                type="text"
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                placeholder="Optional"
                className="input-base"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            {profileSaved && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <Check className="w-3.5 h-3.5" />
                Saved
              </span>
            )}
            <button type="submit" className="btn-primary">
              Save Profile
            </button>
          </div>
        </form>
      </section>

      {/* Email & Password */}
      <section className="card-surface p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Email & Password
        </h3>

        <form onSubmit={handleSaveCredentials} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="input-base !pl-10"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Current Password *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Required"
                  className="input-base !pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">New Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Optional (6+ chars)"
                  className="input-base !pl-10"
                />
              </div>
            </div>
          </div>

          {credError && <p className="text-xs text-rose-500 font-medium">{credError}</p>}
          {credSaved && <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{credSaved}</p>}

          <div className="flex justify-end">
            <button type="submit" className="btn-primary">
              Update Account
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
