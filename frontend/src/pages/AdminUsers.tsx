import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  BadgeCheck,
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  KeyRound,
  Pencil,
  RefreshCw,
  Search,
  ShieldOff,
  Trash2,
  UserCog,
  UserPlus,
  Users as UsersIcon,
} from 'lucide-react';
import { AdminUser, adminApi } from '@/api/admin.api';
import { resolveMediaUrl } from '@/api/client';
import { appToast } from '@/components/AppToast';
import { useBreadcrumbs } from '@/context/BreadcrumbContext';
import {
  Avatar,
  Badge,
  EmptyRow,
  IconButton,
  PageHeader,
  StatCard,
  Td,
  Th,
  cardClass,
  formatDate,
  inputClass,
} from '@/components/admin/AdminUI';

const KYC_META: Record<string, { tone: string; icon: React.ReactNode; label: string }> = {
  verified: {
    tone: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    label: 'Verified',
  },
  pending: {
    tone: 'border-amber-200 bg-amber-50 text-amber-700',
    icon: <Clock className="h-3.5 w-3.5" />,
    label: 'Pending',
  },
  submitted: {
    tone: 'border-amber-200 bg-amber-50 text-amber-700',
    icon: <Clock className="h-3.5 w-3.5" />,
    label: 'Pending',
  },
  under_review: {
    tone: 'border-blue-200 bg-blue-50 text-blue-700',
    icon: <Clock className="h-3.5 w-3.5" />,
    label: 'Under Review',
  },
  info_required: {
    tone: 'border-purple-200 bg-purple-50 text-purple-700',
    icon: <AlertOctagon className="h-3.5 w-3.5" />,
    label: 'Info Required',
  },
  rejected: {
    tone: 'border-red-200 bg-red-50 text-red-700',
    icon: <Ban className="h-3.5 w-3.5" />,
    label: 'Rejected',
  },
  not_submitted: {
    tone: 'border-gray-200 bg-gray-50 text-gray-500',
    icon: <ShieldOff className="h-3.5 w-3.5" />,
    label: 'Not Submitted',
  },
};

const EMPTY_CREATE_FORM = {
  phone: '',
  full_name: '',
  email: '',
  role: 'customer',
  send_otp: true,
};

const ROLE_TONE: Record<string, string> = {
  admin: 'border-blue-200 bg-blue-50 text-blue-700',
  customer: 'border-gray-200 bg-gray-50 text-gray-700',
  vendor: 'border-purple-200 bg-purple-50 text-purple-700',
};

/** Short, stable public id — the screenshots show #SK-XXXX rather than a raw uuid. */
const shortId = (id: string) => `#SK-${id.slice(0, 4).toUpperCase()}`;

export const AdminUsersPage: React.FC = () => {
  useBreadcrumbs([{ label: 'Admin', to: '/admin' }, { label: 'Users' }]);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [detail, setDetail] = useState<AdminUser | null>(null);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [draftRole, setDraftRole] = useState('customer');
  const [draftActive, setDraftActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);
  const [createSaving, setCreateSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { items } = await adminApi.listUsers({ limit: 200 });
      setUsers(items);
    } catch (error) {
      appToast.apiError(error, 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return users;

    return users.filter(
      (u) =>
        (u.full_name ?? '').toLowerCase().includes(term) ||
        u.phone.toLowerCase().includes(term) ||
        (u.email ?? '').toLowerCase().includes(term),
    );
  }, [users, search]);

  const stats = useMemo(
    () => ({
      total: users.length,
      verified: users.filter((u) => u.kyc_status === 'verified').length,
      unverified: users.filter((u) => u.kyc_status !== 'verified').length,
    }),
    [users],
  );

  const openCreate = () => {
    setCreateForm(EMPTY_CREATE_FORM);
    setCreating(true);
  };

  const handleCreate = async () => {
    const phone = createForm.phone.trim();
    const fullName = createForm.full_name.trim();

    if (!phone || !fullName) {
      appToast.error('Phone and full name are required.');
      return;
    }

    setCreateSaving(true);
    try {
      const result = await adminApi.createUser({
        phone,
        full_name: fullName,
        email: createForm.email.trim() || undefined,
        role: createForm.role,
        send_otp: createForm.send_otp,
      });

      // The account is created even if OTP delivery fails, so report the two
      // outcomes separately rather than implying the code went out.
      if (createForm.send_otp && !result.otp_sent) {
        appToast.warn(
          `${fullName} was created, but the login code could not be sent. Use "Send login OTP" to retry.`,
        );
      } else if (createForm.send_otp) {
        appToast.success(`${fullName} created. A login OTP was sent to ${result.data.phone}.`);
      } else {
        appToast.success(`${fullName} created.`);
      }

      setCreating(false);
      await load();
    } catch (error) {
      appToast.apiError(error, 'Failed to create the user');
    } finally {
      setCreateSaving(false);
    }
  };

  const handleSendOtp = async (user: AdminUser) => {
    try {
      await adminApi.sendUserOtp(user.id);
      appToast.success(`Login OTP sent to ${user.phone}.`);
    } catch (error) {
      appToast.apiError(error, 'Failed to send the OTP');
    }
  };

  const startEdit = (user: AdminUser) => {
    setEditing(user);
    setDraftRole(user.role);
    setDraftActive(user.is_active !== false);
  };

  const handleSave = async () => {
    if (!editing) return;

    setSaving(true);
    try {
      await adminApi.updateUser(editing.id, { role: draftRole, is_active: draftActive });
      appToast.success(`${editing.full_name ?? 'User'} updated.`);
      setEditing(null);
      await load();
    } catch (error) {
      appToast.apiError(error, 'Failed to update the user');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user: AdminUser) => {
    const next = !(user.is_active !== false);
    if (
      !window.confirm(
        next
          ? `Reactivate ${user.full_name ?? user.phone}?`
          : `Deactivate ${user.full_name ?? user.phone}? They will not be able to sign in.`,
      )
    ) {
      return;
    }

    try {
      await adminApi.updateUser(user.id, { is_active: next });
      appToast.success(next ? 'User reactivated.' : 'User deactivated.');
      await load();
    } catch (error) {
      appToast.apiError(error, 'Failed to update the user');
    }
  };

  return (
    <div className="space-y-5 py-6">
      <PageHeader
        title="User Management"
        subtitle="Oversee and manage your growing community of installment shoppers."
        actions={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
          >
            <UserPlus className="h-4 w-4" />
            Add New User
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Users"
          value={stats.total}
          icon={<UsersIcon className="h-5 w-5" />}
          iconTone="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Verified"
          value={stats.verified}
          valueTone="text-emerald-600"
          icon={<BadgeCheck className="h-5 w-5" />}
          iconTone="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Unverified"
          value={stats.unverified}
          valueTone="text-red-600"
          icon={<AlertOctagon className="h-5 w-5" />}
          iconTone="bg-red-50 text-red-600"
        />
      </div>

      {/* Search */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone or email..."
            className={`${inputClass} bg-white py-3 pl-10`}
          />
        </div>

        <button
          onClick={load}
          aria-label="Refresh users"
          className="rounded-xl border border-gray-200 bg-white p-3 text-gray-600 transition hover:bg-gray-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Table */}
      <div className={cardClass}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[58rem]">
            <thead className="border-b border-gray-100 bg-gray-50/60">
              <tr>
                <Th>User ID</Th>
                <Th>User Name &amp; Contact</Th>
                <Th>Role</Th>
                <Th>KYC Status</Th>
                <Th>Registered On</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {visible.map((u) => {
                const kyc = KYC_META[u.kyc_status] ?? KYC_META.not_submitted;
                const inactive = u.is_active === false;

                return (
                  <tr
                    key={u.id}
                    className={`transition hover:bg-gray-50 ${inactive ? 'opacity-60' : ''}`}
                  >
                    <Td className="text-sm font-medium text-gray-400">{shortId(u.id)}</Td>

                    <Td>
                      <span className="flex items-center gap-3">
                        <Avatar
                          name={u.full_name}
                          src={resolveMediaUrl(u.profile_photo_url)}
                        />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-gray-900">
                            {u.full_name ?? 'Unnamed'}
                          </span>
                          <span className="block truncate text-xs text-gray-400">{u.phone}</span>
                        </span>
                      </span>
                    </Td>

                    <Td>
                      <Badge tone={ROLE_TONE[u.role] ?? ROLE_TONE.customer}>
                        {u.role.charAt(0).toUpperCase() + u.role.slice(1)}
                      </Badge>
                    </Td>

                    <Td>
                      <Badge tone={kyc.tone}>
                        {kyc.icon}
                        {kyc.label}
                      </Badge>
                    </Td>

                    <Td className="text-sm text-gray-500">{formatDate(u.created_at)}</Td>

                    <Td>
                      <span className="flex items-center justify-end gap-1">
                        <IconButton label="View user" onClick={() => setDetail(u)}>
                          <Eye className="h-4 w-4" />
                        </IconButton>
                        <IconButton label="Edit user" onClick={() => startEdit(u)}>
                          <Pencil className="h-4 w-4" />
                        </IconButton>
                        <IconButton label="Change role" onClick={() => startEdit(u)}>
                          <UserCog className="h-4 w-4" />
                        </IconButton>
                        <IconButton label="Send login OTP" onClick={() => handleSendOtp(u)}>
                          <KeyRound className="h-4 w-4" />
                        </IconButton>
                        <IconButton
                          label={inactive ? 'Reactivate user' : 'Deactivate user'}
                          tone="hover:bg-red-50 hover:text-red-600"
                          onClick={() => handleToggleActive(u)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </IconButton>
                      </span>
                    </Td>
                  </tr>
                );
              })}

              {!loading && visible.length === 0 && (
                <EmptyRow colSpan={6} message="No users match your search." />
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail modal */}
      {detail && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setDetail(null)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
              <div className="flex flex-col items-center text-center">
                <Avatar
                  name={detail.full_name}
                  src={resolveMediaUrl(detail.profile_photo_url)}
                />
                <h3 className="mt-3 text-lg font-bold text-gray-900">
                  {detail.full_name ?? 'Unnamed'}
                </h3>
                <p className="text-sm text-gray-500">{detail.phone}</p>
              </div>

              <dl className="mt-6 space-y-3 text-sm">
                {[
                  ['User ID', shortId(detail.id)],
                  ['Email', detail.email ?? '—'],
                  ['Role', detail.role],
                  ['KYC', (KYC_META[detail.kyc_status] ?? KYC_META.not_submitted).label],
                  ['Trust score', String(detail.trust_score)],
                  ['Status', detail.is_active === false ? 'Deactivated' : 'Active'],
                  ['Registered', formatDate(detail.created_at)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex justify-between border-b border-gray-100 pb-3 last:border-0"
                  >
                    <dt className="text-gray-500">{label}</dt>
                    <dd className="font-medium capitalize text-gray-900">{value}</dd>
                  </div>
                ))}
              </dl>

              <button
                onClick={() => setDetail(null)}
                className="mt-6 w-full rounded-xl bg-gray-900 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
              >
                Close
              </button>
            </div>
          </div>
        </>
      )}

      {/* Create modal */}
      {creating && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setCreating(false)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
              <h3 className="text-lg font-bold text-gray-900">Add new user</h3>
              <p className="mt-0.5 text-sm text-gray-500">
                Creates the account and texts them a one-time login code.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Phone <span className="text-red-500">*</span>
                  </label>
                  <input
                    value={createForm.phone}
                    onChange={(e) => setCreateForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="98XXXXXXXX"
                    className={inputClass}
                  />
                  <p className="mt-1 text-xs text-gray-400">
                    Nepali mobile number. This is how they sign in.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Full name <span className="text-red-500">*</span>
                  </label>
                  <input
                    value={createForm.full_name}
                    onChange={(e) => setCreateForm((f) => ({ ...f, full_name: e.target.value }))}
                    placeholder="Nikita Thapa"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Email</label>
                  <input
                    type="email"
                    value={createForm.email}
                    onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="Optional"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Role</label>
                  <select
                    value={createForm.role}
                    onChange={(e) => setCreateForm((f) => ({ ...f, role: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="customer">Customer</option>
                    <option value="vendor">Vendor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <label className="flex items-start gap-2 rounded-xl bg-gray-50 p-3 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={createForm.send_otp}
                    onChange={(e) => setCreateForm((f) => ({ ...f, send_otp: e.target.checked }))}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>
                    Send a login OTP now
                    <span className="mt-0.5 block text-xs text-gray-500">
                      They cannot sign in until they receive a code. You can resend it later.
                    </span>
                  </span>
                </label>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setCreating(false)}
                  className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreate}
                  disabled={createSaving}
                  className="flex-1 rounded-xl bg-gray-900 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
                >
                  {createSaving ? 'Creating...' : 'Create user'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Edit modal */}
      {editing && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setEditing(null)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
              <h3 className="text-lg font-bold text-gray-900">Edit user</h3>
              <p className="mt-0.5 text-sm text-gray-500">
                {editing.full_name ?? editing.phone}
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Role</label>
                  <select
                    value={draftRole}
                    onChange={(e) => setDraftRole(e.target.value)}
                    className={inputClass}
                  >
                    <option value="customer">Customer</option>
                    <option value="vendor">Vendor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={draftActive}
                    onChange={(e) => setDraftActive(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Account active (can sign in)
                </label>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setEditing(null)}
                  className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 rounded-xl bg-gray-900 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminUsersPage;
