import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { HelpCircle, Plus, RefreshCw, Save, Search, Settings, Trash2 } from 'lucide-react';
import { CreateFaqPayload, Faq, faqApi } from '@/api/faq.api';
import { settingsApi, SiteSettings } from '@/api/settings.api';
import { notify } from '@/components/AppToast';
import { useBreadcrumbs } from '@/context/BreadcrumbContext';

type Tab = 'faqs' | 'settings';

const EMPTY_DRAFT: CreateFaqPayload = {
  question: '',
  answer: '',
  category: '',
  is_published: true,
  sort_order: 0,
};

const inputClass =
  'w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100';

export const AdminFaqsPage: React.FC = () => {
  useBreadcrumbs([{ label: 'Admin', to: '/admin' }, { label: 'FAQs & Support' }]);

  const [tab, setTab] = useState<Tab>('faqs');
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  // null = nothing selected; a Faq = editing; EMPTY_DRAFT id-less = creating.
  const [selected, setSelected] = useState<Faq | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [draft, setDraft] = useState<CreateFaqPayload>(EMPTY_DRAFT);

  const [settings, setSettings] = useState<SiteSettings>({});
  const [settingsSaving, setSettingsSaving] = useState(false);

  const loadFaqs = useCallback(async () => {
    setLoading(true);
    try {
      const { items } = await faqApi.listAdmin({ limit: 200 });
      setFaqs(items);
    } catch (error) {
      notify.apiError(error, 'Failed to load FAQs');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      setSettings(await settingsApi.getAll());
    } catch (error) {
      notify.apiError(error, 'Failed to load support settings');
    }
  }, []);

  useEffect(() => {
    loadFaqs();
  }, [loadFaqs]);

  useEffect(() => {
    if (tab === 'settings') loadSettings();
  }, [tab, loadSettings]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    faqs.forEach((f) => f.category && set.add(f.category));
    return Array.from(set).sort();
  }, [faqs]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return faqs.filter((f) => {
      const matchesTerm =
        !term ||
        f.question.toLowerCase().includes(term) ||
        f.answer.toLowerCase().includes(term);
      const matchesCategory = !category || f.category === category;
      return matchesTerm && matchesCategory;
    });
  }, [faqs, search, category]);

  const startCreate = () => {
    setIsCreating(true);
    setSelected(null);
    setDraft(EMPTY_DRAFT);
  };

  const startEdit = (faq: Faq) => {
    setIsCreating(false);
    setSelected(faq);
    setDraft({
      question: faq.question,
      answer: faq.answer,
      category: faq.category ?? '',
      is_published: faq.is_published,
      sort_order: faq.sort_order,
    });
  };

  const closeEditor = () => {
    setSelected(null);
    setIsCreating(false);
    setDraft(EMPTY_DRAFT);
  };

  const handleSave = async () => {
    if (!draft.question.trim() || !draft.answer.trim()) {
      notify.warn('Question and answer are both required.');
      return;
    }

    setSaving(true);
    try {
      const payload: CreateFaqPayload = {
        ...draft,
        category: draft.category?.trim() ? draft.category.trim() : null,
      };

      if (isCreating) {
        await faqApi.create(payload);
        notify.success('FAQ created.');
      } else if (selected) {
        await faqApi.update(selected.id, payload);
        notify.success('FAQ updated.');
      }

      closeEditor();
      await loadFaqs();
    } catch (error) {
      notify.apiError(error, 'Failed to save the FAQ');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (faq: Faq) => {
    if (!window.confirm(`Delete "${faq.question}"? This cannot be undone.`)) return;

    try {
      await faqApi.remove(faq.id);
      notify.success('FAQ deleted.');
      if (selected?.id === faq.id) closeEditor();
      await loadFaqs();
    } catch (error) {
      notify.apiError(error, 'Failed to delete the FAQ');
    }
  };

  const handleSaveSettings = async () => {
    setSettingsSaving(true);
    try {
      const saved = await settingsApi.updateBulk(settings);
      setSettings(saved);
      notify.success('Support settings saved.');
    } catch (error) {
      notify.apiError(error, 'Failed to save support settings');
    } finally {
      setSettingsSaving(false);
    }
  };

  const editorOpen = isCreating || !!selected;

  return (
    <div className="space-y-5 py-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">FAQ &amp; Support Management</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Manage FAQs shown to users and configure support channel settings.
          </p>
        </div>

        <button
          onClick={startCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
        >
          <Plus className="h-4 w-4" />
          New FAQ
        </button>
      </div>

      {/* Tabs */}
      <div className="inline-flex gap-1 rounded-2xl border border-gray-200 bg-white p-1 shadow-sm">
        {([
          { key: 'faqs', label: 'FAQs', icon: HelpCircle },
          { key: 'settings', label: 'Support Settings', icon: Settings },
        ] as const).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              tab === key ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'faqs' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
          {/* List */}
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm lg:col-span-3">
            <div className="flex flex-wrap items-center gap-3 p-4">
              <div className="relative min-w-[12rem] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search question or answer..."
                  className={`${inputClass} pl-9`}
                />
              </div>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`${inputClass} w-auto`}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <button
                onClick={loadFaqs}
                aria-label="Refresh FAQs"
                className="rounded-xl border border-gray-200 p-2.5 text-gray-600 transition hover:bg-gray-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex items-center justify-between border-y border-gray-100 bg-gray-50/60 px-5 py-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                FAQ
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                {visible.length} items
              </span>
            </div>

            <div className="divide-y divide-gray-100">
              {visible.map((faq) => (
                <div
                  key={faq.id}
                  onClick={() => startEdit(faq)}
                  className={`group cursor-pointer px-5 py-4 transition hover:bg-gray-50 ${
                    selected?.id === faq.id ? 'bg-emerald-50/50' : ''
                  }`}
                >
                  <div className="mb-2 flex items-center gap-2">
                    {faq.category && (
                      <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-semibold uppercase text-gray-600">
                        {faq.category}
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase ${
                        faq.is_published
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-amber-200 bg-amber-50 text-amber-700'
                      }`}
                    >
                      {faq.is_published ? 'Published' : 'Hidden'}
                    </span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(faq);
                      }}
                      aria-label={`Delete ${faq.question}`}
                      className="ml-auto rounded-lg p-1.5 text-gray-300 opacity-0 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="font-semibold text-gray-900">{faq.question}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-gray-500">{faq.answer}</p>
                </div>
              ))}

              {!loading && visible.length === 0 && (
                <p className="px-5 py-12 text-center text-sm text-gray-500">
                  No FAQs match your filters.
                </p>
              )}
            </div>
          </div>

          {/* Editor */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
            {editorOpen ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-gray-900">
                    {isCreating ? 'New FAQ' : 'Edit FAQ'}
                  </h2>
                  <button
                    onClick={closeEditor}
                    className="text-sm font-medium text-gray-500 transition hover:text-gray-900"
                  >
                    Cancel
                  </button>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">Question</label>
                  <input
                    value={draft.question}
                    onChange={(e) => setDraft({ ...draft, question: e.target.value })}
                    placeholder="How do I make a purchase using EMI?"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">Answer</label>
                  <textarea
                    value={draft.answer}
                    onChange={(e) => setDraft({ ...draft, answer: e.target.value })}
                    rows={6}
                    placeholder="Explain the answer clearly..."
                    className={`${inputClass} resize-none`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                      Category
                    </label>
                    <input
                      value={draft.category ?? ''}
                      onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                      placeholder="payment"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                      Sort order
                    </label>
                    <input
                      type="number"
                      value={draft.sort_order ?? 0}
                      onChange={(e) =>
                        setDraft({ ...draft, sort_order: Number(e.target.value) || 0 })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={!!draft.is_published}
                    onChange={(e) => setDraft({ ...draft, is_published: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Published (visible to users)
                </label>

                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            ) : (
              <div className="flex h-full min-h-[20rem] flex-col items-center justify-center text-center">
                <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gray-50">
                  <HelpCircle className="h-8 w-8 text-gray-300" />
                </div>
                <p className="mb-5 text-sm text-gray-500">
                  Select a FAQ to edit or create a new one
                </p>
                <button
                  onClick={startCreate}
                  className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
                >
                  <Plus className="h-4 w-4" />
                  New FAQ
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Support settings */
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-gray-900">Support channels</h2>
          <p className="mt-0.5 text-sm text-gray-500">
            These details are shown to customers on the Support page.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              { key: 'support_email', label: 'Support email', placeholder: 'support@example.test' },
              { key: 'support_phone', label: 'Support phone', placeholder: '+977 1 4123456' },
              { key: 'support_hours', label: 'Support hours', placeholder: 'Mon-Fri 9AM-6PM' },
              { key: 'live_chat_enabled', label: 'Live chat enabled', placeholder: 'true / false' },
            ].map(({ key, label, placeholder }) => (
              <div key={key}>
                <label className="mb-1 block text-xs font-semibold text-gray-700">{label}</label>
                <input
                  value={settings[key] ?? ''}
                  onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
                  placeholder={placeholder}
                  className={inputClass}
                />
              </div>
            ))}
          </div>

          <button
            onClick={handleSaveSettings}
            disabled={settingsSaving}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {settingsSaving ? 'Saving...' : 'Save settings'}
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminFaqsPage;
