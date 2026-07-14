import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ImageIcon, Info, Loader2, RotateCcw, Save } from 'lucide-react';
import { UpdateProfilePayload, UserProfile, usersApi } from '@/api/users.api';
import { useAuthStore } from '@/store/auth.store';
import { resolveMediaUrl } from '@/api/client';
import { notify } from '@/components/AppToast';
import { useBreadcrumbs } from '@/context/BreadcrumbContext';

const inputClass =
  'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

const labelClass = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-gray-400';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface FormState {
  full_name: string;
  email: string;
  date_of_birth: string;
  gender: string;
  address_ward: string;
  address_district: string;
}

const toForm = (profile: UserProfile): FormState => ({
  full_name: profile.full_name ?? '',
  email: profile.email ?? '',
  // <input type="date"> needs a bare yyyy-mm-dd, not an ISO timestamp.
  date_of_birth: profile.date_of_birth ? profile.date_of_birth.slice(0, 10) : '',
  gender: profile.gender ?? '',
  address_ward: profile.address_ward ?? '',
  address_district: profile.address_district ?? '',
});

const initialsOf = (name?: string | null) =>
  (name || 'SK')
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .join('')
    .slice(0, 2)
    .toUpperCase();

export const ProfilePage: React.FC = () => {
  useBreadcrumbs([{ label: 'Profile' }]);

  const setUser = useAuthStore((state) => state.setUser);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await usersApi.getMe();
      setProfile(data);
      setForm(toForm(data));
    } catch (error) {
      notify.apiError(error, 'Unable to load your profile');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const update = (field: keyof FormState, value: string) =>
    setForm((current) => (current ? { ...current, [field]: value } : current));

  const handleReset = () => {
    if (profile) setForm(toForm(profile));
  };

  const handlePhotoPick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Let the same file be re-picked after an error.
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      notify.error('Please choose a JPEG, PNG or WebP image.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      notify.error('That image is larger than 5 MB.');
      return;
    }

    setUploading(true);
    try {
      const updated = await usersApi.uploadAvatar(file);
      setProfile(updated);
      setUser({ ...(updated as any) });
      notify.success('Profile photo updated.');
    } catch (error) {
      notify.apiError(error, 'Failed to upload your photo');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!form) return;

    if (!form.full_name.trim()) {
      notify.error('Full name is required.');
      return;
    }

    setSaving(true);
    try {
      // Send only fields that carry a value — a blank field means "not provided".
      const payload: UpdateProfilePayload = {};
      (Object.keys(form) as (keyof FormState)[]).forEach((key) => {
        const value = form[key].trim();
        if (value) payload[key] = value;
      });

      const updated = await usersApi.updateMe(payload);
      setProfile(updated);
      setForm(toForm(updated));
      setUser({ ...(updated as any) });
      notify.success('Profile updated successfully.');
    } catch (error) {
      notify.apiError(error, 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form || !profile) {
    return (
      <div className="space-y-5 p-6">
        <div className="h-44 animate-pulse rounded-2xl bg-gray-200" />
        <div className="h-96 animate-pulse rounded-2xl bg-gray-200" />
      </div>
    );
  }

  const photoUrl = resolveMediaUrl(profile.profile_photo_url);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-emerald-600 p-8 text-white">
        <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-emerald-100">
              Profile
            </p>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Account Settings</h1>
            <p className="mt-2 text-sm text-emerald-50">
              Keep your details updated for faster approvals and better trust scoring.
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-white/20 bg-white/10 p-4">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt=""
                className="h-14 w-14 flex-shrink-0 rounded-full border-2 border-white/40 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full border-2 border-white/40 bg-white/10 text-lg font-bold">
                {initialsOf(profile.full_name)}
              </div>
            )}
            <div>
              <p className="text-base font-bold">{profile.full_name || 'Guest'}</p>
              <p className="text-sm text-emerald-100">{profile.phone}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile information */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-bold text-gray-900">Profile information</h2>
          <p className="mt-0.5 text-sm text-gray-500">These details show on your account.</p>

          <div className="mt-6 flex flex-col gap-8 sm:flex-row">
            {/* Photo */}
            <div className="flex flex-col items-center gap-3">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt=""
                  className="h-32 w-32 rounded-full border border-gray-200 object-cover"
                />
              ) : (
                <div className="flex h-32 w-32 items-center justify-center rounded-full bg-emerald-500 text-3xl font-bold text-white">
                  {initialsOf(profile.full_name)}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoPick}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImageIcon className="h-4 w-4" />
                )}
                {uploading ? 'Uploading…' : 'Change photo'}
              </button>

              <p className="text-xs text-gray-400">JPEG, PNG or WebP · max 5 MB</p>
            </div>

            {/* Fields */}
            <div className="grid flex-1 grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Full name</label>
                <input
                  value={form.full_name}
                  onChange={(e) => update('full_name', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Phone</label>
                {/* Phone is the login identifier - changing it is not supported here. */}
                <input
                  readOnly
                  value={profile.phone}
                  className={`${inputClass} bg-gray-50 text-gray-500`}
                />
              </div>

              <div>
                <label className={labelClass}>Date of birth</label>
                <input
                  type="date"
                  value={form.date_of_birth}
                  onChange={(e) => update('date_of_birth', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>Gender</label>
                <select
                  value={form.gender}
                  onChange={(e) => update('gender', e.target.value)}
                  className={inputClass}
                >
                  {/* Values must match UpdateMeDto's @IsIn(['male','female','other']). */}
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">Address</h2>
          <p className="mt-0.5 text-sm text-gray-500">Ward and district help with KYC.</p>

          <div className="mt-6 space-y-5">
            <div>
              <label className={labelClass}>Ward</label>
              <input
                value={form.address_ward}
                onChange={(e) => update('address_ward', e.target.value)}
                placeholder="e.g. 01"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>District</label>
              <input
                value={form.address_district}
                onChange={(e) => update('address_district', e.target.value)}
                placeholder="e.g. Kathmandu"
                className={inputClass}
              />
            </div>

            <div className="flex gap-2.5 rounded-xl bg-blue-50 p-4">
              <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-500" />
              <p className="text-sm text-blue-700">
                Address details are used for KYC verification and delivery.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Save bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-gray-900">Save your changes</p>
          <p className="text-xs text-gray-500">Ensure details match official documents.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleReset}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>

          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
};
