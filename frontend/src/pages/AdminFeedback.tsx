import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Mail, RefreshCw, Save, Search, Trash2, User, X } from 'lucide-react';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
  Feedback,
  FeedbackStatus,
  feedbackApi,
} from '@/api/feedback.api';
import { notify } from '@/components/AppToast';
import { useBreadcrumbs } from '@/context/BreadcrumbContext';

const inputClass =
  'w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100';

const STATUS_LABELS: Record<FeedbackStatus, string> = {
  new: 'New',
  in_review: 'In Review',
  resolved: 'Resolved',
  closed: 'Closed',
};

const STATUS_BADGE: Record<FeedbackStatus, string> = {
  new: 'border-amber-200 bg-amber-50 text-amber-700',
  in_review: 'border-blue-200 bg-blue-50 text-blue-700',
  resolved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  closed: 'border-gray-200 bg-gray-50 text-gray-600',
};

const STAT_ACCENT: Record<FeedbackStatus, string> = {
  new: 'text-amber-600',
  in_review: 'text-blue-600',
  resolved: 'text-emerald-600',
  closed: 'text-gray-500',
};

const formatDate = (value: string) => new Date(value).toLocaleDateString();
const formatDateTime = (value: string) => new Date(value).toLocaleString();

export const AdminFeedbackPage: React.FC = () => {
  useBreadcrumbs([{ label: 'Admin', to: '/admin' }, { label: 'Feedback' }]);

  const [items, setItems] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | FeedbackStatus>('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [selected, setSelected] = useState<Feedback | null>(null);
  const [draftStatus, setDraftStatus] = useState<FeedbackStatus>('new');
  const [draftReply, setDraftReply] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { items: rows } = await feedbackApi.listAdmin({ limit: 200 });
      setItems(rows);
    } catch (error) {
      notify.apiError(error, 'Failed to load feedback');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const base: Record<FeedbackStatus, number> = {
      new: 0,
      in_review: 0,
      resolved: 0,
      closed: 0,
    };
    items.forEach((f) => {
      base[f.status] = (base[f.status] ?? 0) + 1;
    });
    return base;
  }, [items]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((f) => {
      const matchesTerm =
        !term ||
        f.subject.toLowerCase().includes(term) ||
        f.message.toLowerCase().includes(term) ||
        (f.name ?? '').toLowerCase().includes(term) ||
        (f.email ?? '').toLowerCase().includes(term);
      const matchesStatus = !statusFilter || f.status === statusFilter;
      const matchesCategory = !categoryFilter || f.category === categoryFilter;
      return matchesTerm && matchesStatus && matchesCategory;
    });
  }, [items, search, statusFilter, categoryFilter]);

  const select = (feedback: Feedback) => {
    setSelected(feedback);
    setDraftStatus(feedback.status);
    setDraftReply(feedback.admin_reply ?? '');
  };

  const handleSave = async () => {
    if (!selected) return;

    setSaving(true);
    try {
      await feedbackApi.update(selected.id, {
        status: draftStatus,
        admin_reply: draftReply.trim() ? draftReply.trim() : undefined,
      });
      notify.success('Feedback updated.');
      setSelected(null);
      await load();
    } catch (error) {
      notify.apiError(error, 'Failed to update feedback');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    if (!window.confirm(`Delete "${selected.subject}"? This cannot be undone.`)) return;

    try {
      await feedbackApi.remove(selected.id);
      notify.success('Feedback deleted.');
      setSelected(null);
      await load();
    } catch (error) {
      notify.apiError(error, 'Failed to delete feedback');
    }
  };

  return (
    <div className="space-y-5 py-6">
      {/* Header + stats */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Feedback Inbox</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Review, respond to, and manage user feedback submissions.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {FEEDBACK_STATUSES.map((status) => (
            <div
              key={status}
              className="min-w-[6.5rem] rounded-2xl border border-gray-200 bg-white p-4 text-center shadow-sm"
            >
              <p className={`text-2xl font-bold ${STAT_ACCENT[status]}`}>{counts[status]}</p>
              <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                {STATUS_LABELS[status]}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        {/* List */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm lg:col-span-3">
          <div className="flex flex-wrap items-center gap-3 p-4">
            <div className="relative min-w-[10rem] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search feedback..."
                className={`${inputClass} pl-9`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as '' | FeedbackStatus)}
              className={`${inputClass} w-auto`}
            >
              <option value="">All statuses</option>
              {FEEDBACK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={`${inputClass} w-auto`}
            >
              <option value="">All categories</option>
              {FEEDBACK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button
              onClick={load}
              aria-label="Refresh feedback"
              className="rounded-xl border border-gray-200 p-2.5 text-gray-600 transition hover:bg-gray-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="flex items-center justify-between border-y border-gray-100 bg-gray-50/60 px-5 py-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Submissions
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              {visible.length} items
            </span>
          </div>

          <div className="divide-y divide-gray-100">
            {visible.map((f) => (
              <button
                key={f.id}
                onClick={() => select(f)}
                className={`block w-full px-5 py-4 text-left transition hover:bg-gray-50 ${
                  selected?.id === f.id ? 'bg-emerald-50/50' : ''
                }`}
              >
                <div className="mb-2 flex items-center gap-2">
                  <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-semibold uppercase text-gray-600">
                    {f.category}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase ${STATUS_BADGE[f.status]}`}
                  >
                    {STATUS_LABELS[f.status]}
                  </span>
                </div>

                <p className="font-semibold text-gray-900">{f.subject}</p>
                <p className="mt-1 line-clamp-1 text-sm text-gray-500">{f.message}</p>

                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-gray-400">
                  <span className="inline-flex items-center gap-1">
                    <User className="h-3.5 w-3.5" />
                    {f.name ?? 'Anonymous'}
                  </span>
                  {f.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" />
                      {f.email}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDate(f.created_at)}
                  </span>
                </div>
              </button>
            ))}

            {!loading && visible.length === 0 && (
              <p className="px-5 py-12 text-center text-sm text-gray-500">
                No feedback matches your filters.
              </p>
            )}
          </div>
        </div>

        {/* Detail */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
          {selected ? (
            <div className="flex h-full flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold text-gray-900">{selected.subject}</h2>
                  <p className="mt-0.5 text-xs text-gray-400">
                    {selected.name ?? 'Anonymous'} • {formatDateTime(selected.created_at)}
                  </p>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  aria-label="Close detail"
                  className="rounded-lg p-1 text-gray-400 transition hover:bg-gray-50 hover:text-gray-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 rounded-xl bg-gray-50 p-4 text-sm text-gray-700">
                {selected.message}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">Status</label>
                  <select
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as FeedbackStatus)}
                    className={inputClass}
                  >
                    {FEEDBACK_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Submitted at
                  </label>
                  <input
                    readOnly
                    value={formatDateTime(selected.created_at)}
                    className={`${inputClass} text-gray-500`}
                  />
                </div>
              </div>

              <div className="mt-4 flex-1">
                <label className="mb-1 block text-xs font-semibold text-gray-700">Admin reply</label>
                <textarea
                  value={draftReply}
                  onChange={(e) => setDraftReply(e.target.value)}
                  rows={7}
                  placeholder="Write a response to the customer."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="mt-5 flex items-center gap-3">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
                <button
                  onClick={handleDelete}
                  aria-label="Delete feedback"
                  className="rounded-xl border border-red-200 p-2.5 text-red-600 transition hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[20rem] flex-col items-center justify-center text-center">
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gray-50">
                <Mail className="h-8 w-8 text-gray-300" />
              </div>
              <p className="text-sm text-gray-500">Select a submission to review and respond</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminFeedbackPage;
