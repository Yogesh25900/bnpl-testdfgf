import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  ImageIcon,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { UpdateProfilePayload, UserProfile, usersApi } from '@/api/users.api';
import { useAuthStore } from '@/store/auth.store';
import { notify } from '@/components/AppToast';
import { useBreadcrumbs } from '@/context/BreadcrumbContext';

const inputClass =
  'w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100';

interface FormState {
  full_name: string;
  email: string;
  date_of_birth: string;
  gender: string;
  address_ward: string;
  address_district: string;
  profile_photo_url: string;
}

const toForm = (profile: UserProfile): FormState => ({
  full_name: profile.full_name ?? '',
  email: profile.email ?? '',
  // <input type="date"> needs a bare yyyy-mm-dd, not an ISO timestamp.
  date_of_birth: profile.date_of_birth ? profile.date_of_birth.slice(0, 10) : '',
  gender: profile.gender ?? '',
  address_ward: profile.address_ward ?? '',
  address_district: profile.address_district ?? '',
  profile_photo_url: profile.profile_photo_url ?? '',
});

export const AdminProfilePage: React.FC = () => {
  useBreadcrumbs([{ label: 'Admin', to: '/admin' }, { label: 'My Profile' }]);

  const setUser = useAuthStore((state) => state.setUser);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await usersApi.getMe();
      setProfile(data);
      setForm(toForm(data));
    } catch (error) {
      notify.apiError(error, 'Failed to load your profile');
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

  const handleSave = async () => {
    if (!form) return;

    setSaving(true);
    try {
      // Only send fields that carry a value; the API treats empty strings as
      // intentional writes.
      const payload: UpdateProfilePayload = {};
      (Object.keys(form) as (keyof FormState)[]).forEach((key) => {
        const value = form[key].trim();
        if (value) payload[key] = value;
      });

      const updated = await usersApi.updateMe(payload);
      setProfile(updated);
      setForm(toForm(updated));
      setUser({ ...(updated as any) });
      notify.success('Profile updated.');
    } catch (error) {
      notify.apiError(error, 'Failed to save your profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form || !profile) {
    return (
      <div className="space-y-5 py-6">
        <div className="h-32 animate-pulse rounded-2xl border border-gray-200 bg-white shadow-sm" />
        <div className="h-96 animate-pulse rounded-2xl border border-gray-200 bg-white shadow-sm" />
      </div>
    );
  }

  const initial = (profile.full_name || 'A').charAt(0).toUpperCase();

  return (
    <div className="space-y-5 py-6 pb-28">
      {/* Header */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">
          Admin Panel
        </p>
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
      </div>

      {/* Identity card */}
      <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        {profile.profile_photo_url ? (
          <img
            src={profile.profile_photo_url}
            alt=""
            className="h-24 w-24 flex-shrink-0 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-24 w-24 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500 text-3xl font-bold text-white">
            {initial}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-bold text-gray-900">
              {profile.full_name || 'Administrator'}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              {profile.role === 'admin' ? 'Administrator' : profile.role}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-5 text-sm text-gray-500">
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-4 w-4" />
              {profile.phone}
            </span>
            {profile.email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-4 w-4" />
                {profile.email}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 px-6 py-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Status</p>
          <p className="mt-1 text-lg font-bold text-gray-900">Active</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Profile information */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm lg:col-span-2">
          <div className="border-b border-gray-100 p-6">
            <h2 className="text-base font-bold text-gray-900">Profile Information</h2>
            <p className="mt-0.5 text-sm text-gray-500">Update your personal details.</p>
          </div>

          <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                <ImageIcon className="h-3.5 w-3.5" />
                Profile photo URL
              </label>
              <input
                value={form.profile_photo_url}
                onChange={(e) => update('profile_photo_url', e.target.value)}
                placeholder="https://..."
                className={inputClass}
              />
              <p className="mt-1 text-xs text-gray-400">JPEG, PNG or WebP • max 5 MB</p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">Full name</label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  value={form.full_name}
                  onChange={(e) => update('full_name', e.target.value)}
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">Phone</label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                {/* Phone is the login identifier - changing it is not supported here. */}
                <input
                  readOnly
                  value={profile.phone}
                  className={`${inputClass} pl-9 text-gray-500`}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">Date of birth</label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="date"
                  value={form.date_of_birth}
                  onChange={(e) => update('date_of_birth', e.target.value)}
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-gray-700">Gender</label>
              <select
                value={form.gender}
                onChange={(e) => update('gender', e.target.value)}
                className={inputClass}
              >
                {/* Values must match UpdateMeDto's @IsIn(['male','female','other']). */}
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        </div>

        {/* Sidebar cards */}
        <div className="space-y-5">
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 p-6">
              <h2 className="text-base font-bold text-gray-900">Address</h2>
              <p className="mt-0.5 text-sm text-gray-500">Ward and district details.</p>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  Ward
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    value={form.address_ward}
                    onChange={(e) => update('address_ward', e.target.value)}
                    placeholder="e.g. 01"
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  District
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    value={form.address_district}
                    onChange={(e) => update('address_district', e.target.value)}
                    placeholder="e.g. Kathmandu"
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 p-6">
              <h2 className="text-base font-bold text-gray-900">Role &amp; Access</h2>
              <p className="mt-0.5 text-sm text-gray-500">Your system permissions.</p>
            </div>

            <div className="space-y-3 p-6">
              <div className="flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3">
                <span className="text-sm font-medium text-gray-700">Role</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3">
                <span className="text-sm font-medium text-gray-700">Account status</span>
                <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                  Active
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3">
                <span className="text-sm font-medium text-gray-700">2FA</span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                  OTP via SMS
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky save bar */}
      <div className="fixed bottom-0 left-72 right-0 border-t border-gray-200 bg-white px-8 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-gray-900">Save your changes</p>
            <p className="text-xs text-gray-500">Ensure details match official documents.</p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>

            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminProfilePage;
