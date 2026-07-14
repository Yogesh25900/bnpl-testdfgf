import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Clock3,
  FileText,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { KycApplication, KycApplicationStatus, kycApi } from '@/api/kyc.api';
import { appToast } from '@/components/AppToast';
import { useBreadcrumbs } from '@/context/BreadcrumbContext';
import { Badge, PageHeader, cardClass, inputClass } from '@/components/admin/AdminUI';

type Tab = 'all' | KycApplicationStatus;

const TABS: { key: Tab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'info_required', label: 'Info Req.' },
  { key: 'verified', label: 'Verified' },
  { key: 'rejected', label: 'Rejected' },
];

const STATUS_META: Record<
  KycApplicationStatus,
  { tone: string; label: string; icon: React.ReactNode }
> = {
  pending: {
    tone: 'border-amber-200 bg-amber-50 text-amber-700',
    label: 'Pending',
    icon: <Clock3 className="h-3.5 w-3.5" />,
  },
  under_review: {
    tone: 'border-blue-200 bg-blue-50 text-blue-700',
    label: 'Under Review',
    icon: <Clock3 className="h-3.5 w-3.5" />,
  },
  info_required: {
    tone: 'border-purple-200 bg-purple-50 text-purple-700',
    label: 'Info Required',
    icon: <AlertOctagon className="h-3.5 w-3.5" />,
  },
  verified: {
    tone: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    label: 'Verified',
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
  },
  rejected: {
    tone: 'border-red-200 bg-red-50 text-red-700',
    label: 'Rejected',
    icon: <XCircle className="h-3.5 w-3.5" />,
  },
};

const DOC_LABEL: Record<string, string> = {
  id_front: 'Id Front',
  id_back: 'Id Back',
  selfie: 'Selfie',
};

const formatDay = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '—';

const formatMoment = (value?: string | null) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

export const AdminKycReviewPage: React.FC = () => {
  useBreadcrumbs([{ label: 'Admin', to: '/admin' }, { label: 'Identity Verification' }]);

  const [applications, setApplications] = useState<KycApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('all');
  const [filter, setFilter] = useState('');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [docUrls, setDocUrls] = useState<Record<string, string>>({});
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await kycApi.listAdminKyc();
      const list = res?.data ?? [];
      setApplications(list);
      setSelectedId((current) => current ?? list[0]?.id ?? null);
    } catch (error) {
      appToast.apiError(error, 'Failed to load KYC applications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const base: Record<string, number> = {};
    applications.forEach((a) => {
      base[a.status] = (base[a.status] ?? 0) + 1;
    });
    return base;
  }, [applications]);

  const visible = useMemo(() => {
    const term = filter.trim().toLowerCase();
    return applications.filter((a) => {
      const matchesTab = tab === 'all' || a.status === tab;
      const matchesTerm =
        !term ||
        a.full_name.toLowerCase().includes(term) ||
        a.application_number.toLowerCase().includes(term) ||
        a.id_number.toLowerCase().includes(term);
      return matchesTab && matchesTerm;
    });
  }, [applications, tab, filter]);

  const selected = useMemo(
    () => applications.find((a) => a.id === selectedId) ?? null,
    [applications, selectedId],
  );

  // Documents are behind admin auth, so fetch them as blobs rather than
  // pointing <img> at a URL the browser would request without a token.
  useEffect(() => {
    if (!selected) return;

    let cancelled = false;
    const objectUrls: string[] = [];

    (async () => {
      const entries = await Promise.all(
        (selected.documents ?? []).map(async (doc) => {
          try {
            const blob = await kycApi.getAdminDocumentBlob(selected.id, doc.id);
            const url = URL.createObjectURL(blob);
            objectUrls.push(url);
            return [doc.id, url] as const;
          } catch {
            return null;
          }
        }),
      );

      if (!cancelled) {
        setDocUrls(Object.fromEntries(entries.filter(Boolean) as (readonly [string, string])[]));
      }
    })();

    return () => {
      cancelled = true;
      objectUrls.forEach(URL.revokeObjectURL);
    };
  }, [selected]);

  const review = async (status: 'verified' | 'rejected') => {
    if (!selected) return;

    let rejection_reason: string | undefined;
    if (status === 'rejected') {
      const reason = window.prompt('Why is this application being rejected?')?.trim();
      if (!reason) return;
      rejection_reason = reason;
    } else if (!window.confirm(`Verify ${selected.full_name}'s identity?`)) {
      return;
    }

    setSubmitting(true);
    try {
      await kycApi.reviewAdminKyc(selected.id, { status, rejection_reason });
      appToast.success(status === 'verified' ? 'KYC verified.' : 'KYC rejected.');
      await load();
    } catch (error) {
      appToast.apiError(error, 'Failed to submit the review');
    } finally {
      setSubmitting(false);
    }
  };

  const decided = selected?.status === 'verified' || selected?.status === 'rejected';

  return (
    <div className="space-y-5 py-6">
      <PageHeader
        title="KYC Review"
        subtitle="Review identity submissions, inspect documents, and verify or reject applications."
        actions={
          <button
            onClick={load}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === t.key
                ? 'bg-gray-900 text-white'
                : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            {t.label}
            {t.key !== 'all' && counts[t.key] > 0 && (
              <span
                className={`rounded-full px-1.5 text-[11px] font-bold ${
                  tab === t.key ? 'bg-white/20' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {counts[t.key]}
              </span>
            )}
          </button>
        ))}

        <span className="ml-auto text-sm text-gray-400">{visible.length} total</span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        {/* List */}
        <div className={`${cardClass} lg:col-span-1`}>
          <div className="p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter by name or ID..."
                className={`${inputClass} pl-9`}
              />
            </div>
          </div>

          <div className="divide-y divide-gray-100 border-t border-gray-100">
            {visible.map((a) => {
              const meta = STATUS_META[a.status];
              return (
                <button
                  key={a.id}
                  onClick={() => setSelectedId(a.id)}
                  className={`block w-full px-4 py-4 text-left transition hover:bg-gray-50 ${
                    selectedId === a.id ? 'bg-emerald-50/60' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-gray-900">{a.full_name}</span>
                    <Badge tone={meta.tone}>
                      {meta.icon}
                      {meta.label}
                    </Badge>
                  </div>

                  <p className="mt-1 truncate text-xs text-gray-400">{a.application_number}</p>
                  <p className="truncate text-xs text-gray-400">{a.id_number}</p>
                  <p className="mt-1 text-xs text-gray-400">{formatDay(a.submitted_at)}</p>
                </button>
              );
            })}

            {!loading && visible.length === 0 && (
              <p className="px-4 py-12 text-center text-sm text-gray-500">No applications here.</p>
            )}
          </div>
        </div>

        {/* Detail */}
        <div className={`${cardClass} lg:col-span-3`}>
          {selected ? (
            <div className="p-6">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-bold text-gray-900">{selected.full_name}</h2>
                <Badge tone={STATUS_META[selected.status].tone}>
                  {STATUS_META[selected.status].icon}
                  {STATUS_META[selected.status].label}
                </Badge>
              </div>

              <p className="mt-1 text-sm text-gray-400">
                {selected.application_number} • {selected.id_number}
              </p>
              <p className="text-sm text-gray-400">
                Submitted {formatMoment(selected.submitted_at)}
              </p>

              {/* Identity + address */}
              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="rounded-2xl border border-gray-200 p-5">
                  <p className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    <UserIcon className="h-4 w-4" />
                    Identity
                  </p>

                  <dl className="space-y-3 text-sm">
                    {[
                      ['ID type', selected.id_type?.replace('_', ' ')],
                      ['Date of birth', formatDay(selected.date_of_birth)],
                      ['Issued', formatDay(selected.id_issued_at)],
                      ['Expires', formatDay(selected.id_expires_at)],
                    ].map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-4">
                        <dt className="text-gray-500">{label}</dt>
                        <dd className="font-semibold capitalize text-gray-900">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="rounded-2xl border border-gray-200 p-5">
                  <p className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    <MapPin className="h-4 w-4" />
                    Address
                  </p>

                  <dl className="space-y-3 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-500">{selected.address_line_1}</dt>
                      <dd className="font-semibold text-gray-900">{selected.district}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-500">
                        Ward {selected.ward}
                        {selected.address_line_2 ? `, ${selected.address_line_2}` : ''}
                      </dt>
                      <dd className="font-semibold text-gray-900">
                        {selected.province}
                        {selected.country ? `, ${selected.country}` : ''}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Documents */}
              <div className="mt-6">
                <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <FileText className="h-4 w-4 text-gray-400" />
                  Documents
                  <span className="font-normal text-gray-400">Click to preview</span>
                </p>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {(selected.documents ?? []).map((doc) => {
                    const url = docUrls[doc.id];
                    return (
                      <button
                        key={doc.id}
                        onClick={() => url && setLightbox(url)}
                        className="group relative overflow-hidden rounded-xl border border-gray-200"
                      >
                        {url ? (
                          <img
                            src={url}
                            alt={DOC_LABEL[doc.document_type] ?? doc.document_type}
                            className="h-32 w-full object-cover transition group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-32 w-full items-center justify-center bg-gray-50">
                            <span className="text-xs text-gray-400">Loading…</span>
                          </div>
                        )}

                        <span className="absolute inset-x-0 bottom-0 bg-gray-900/70 py-1.5 text-center text-xs font-semibold text-white">
                          {DOC_LABEL[doc.document_type] ?? doc.document_type}
                        </span>
                      </button>
                    );
                  })}

                  {(selected.documents ?? []).length === 0 && (
                    <p className="col-span-full py-8 text-center text-sm text-gray-500">
                      No documents were uploaded.
                    </p>
                  )}
                </div>
              </div>

              {/* Outcome / actions */}
              {decided ? (
                <div
                  className={`mt-6 flex items-center gap-3 rounded-2xl p-5 ${
                    selected.status === 'verified' ? 'bg-emerald-50' : 'bg-red-50'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-white ${
                      selected.status === 'verified' ? 'bg-emerald-500' : 'bg-red-500'
                    }`}
                  >
                    {selected.status === 'verified' ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <XCircle className="h-5 w-5" />
                    )}
                  </span>

                  <div>
                    <p
                      className={`font-bold ${
                        selected.status === 'verified' ? 'text-emerald-900' : 'text-red-900'
                      }`}
                    >
                      KYC {selected.status === 'verified' ? 'Verified' : 'Rejected'}
                    </p>
                    <p
                      className={`text-sm ${
                        selected.status === 'verified' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {selected.status === 'verified'
                        ? `Approved ${formatMoment(selected.reviewed_at)}`
                        : selected.rejection_reason || `Rejected ${formatMoment(selected.reviewed_at)}`}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    onClick={() => review('verified')}
                    disabled={submitting}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Verify identity
                  </button>

                  <button
                    onClick={() => review('rejected')}
                    disabled={submitting}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-60"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-full min-h-[24rem] flex-col items-center justify-center text-center">
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gray-50">
                <ShieldCheck className="h-8 w-8 text-gray-300" />
              </div>
              <p className="text-sm text-gray-500">Select an application to review</p>
            </div>
          )}
        </div>
      </div>

      {/* Document lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6"
          onClick={() => setLightbox(null)}
        >
          <img
            src={lightbox}
            alt=""
            className="max-h-full max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
};

export default AdminKycReviewPage;
