import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Plus, Upload, X } from 'lucide-react';
import {
  EmiPlan,
  InventoryStatus,
  InventoryUpsertPayload,
  inventoryApi,
} from '@/api/inventory.api';
import { resolveMediaUrl } from '@/api/client';
import { appToast } from '@/components/AppToast';
import { useBreadcrumbs } from '@/context/BreadcrumbContext';
import { cardClass, inputClass } from '@/components/admin/AdminUI';

const TERMS: EmiPlan['termMonths'][] = [3, 6, 9, 12];

const CATEGORIES = [
  'Electronics',
  'Smartphone',
  'Laptop',
  'Tablet',
  'Audio',
  'Monitors',
  'Storage',
  'Peripherals',
  'Cameras',
  'Accessories',
];

const STATUSES: { value: InventoryStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
  { value: 'out_of_stock', label: 'Out of stock' },
  { value: 'archived', label: 'Archived' },
];

export const AddInventoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  useBreadcrumbs([
    { label: 'Admin', to: '/admin' },
    { label: 'Inventory', to: '/admin/inventory' },
    { label: isEdit ? 'Edit Item' : 'Add Item' },
  ]);

  const fileInput = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [status, setStatus] = useState<InventoryStatus>('active');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [vendor, setVendor] = useState('');
  const [category, setCategory] = useState('');

  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [features, setFeatures] = useState<string[]>([]);
  const [featureDraft, setFeatureDraft] = useState('');

  // termMonths -> interest rate, only for enabled plans.
  const [plans, setPlans] = useState<Record<number, number>>({});

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);

  const load = useCallback(async () => {
    if (!id) return;

    try {
      const item = await inventoryApi.getById(id);
      setName(item.name);
      setSku(item.sku);
      setStatus(item.status);
      setPrice(String(item.price));
      setQuantity(String(item.quantity));
      setVendor(item.vendor);
      setCategory(item.category);
      setImageUrl(item.imageUrl);
      setFeatures(item.features ?? []);
      setPlans(
        Object.fromEntries((item.emiPlans ?? []).map((p) => [p.termMonths, p.interestRate])),
      );
    } catch (error) {
      appToast.apiError(error, 'Failed to load the product');
      navigate('/admin/inventory');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (file?: File) => {
    if (!file) return;

    setUploading(true);
    try {
      setImageUrl(await inventoryApi.uploadImage(file));
      appToast.success('Image uploaded.');
    } catch (error) {
      appToast.apiError(error, 'Failed to upload the image');
    } finally {
      setUploading(false);
    }
  };

  const togglePlan = (term: EmiPlan['termMonths']) =>
    setPlans((current) => {
      const next = { ...current };
      if (term in next) {
        delete next[term];
      } else {
        next[term] = 0;
      }
      return next;
    });

  const addFeature = () => {
    const value = featureDraft.trim();
    if (!value || features.includes(value)) {
      setFeatureDraft('');
      return;
    }
    setFeatures((f) => [...f, value]);
    setFeatureDraft('');
  };

  const handleSubmit = async () => {
    if (!name.trim() || !sku.trim() || !vendor.trim() || !category.trim()) {
      appToast.warn('Name, SKU, vendor and category are required.');
      return;
    }

    const priceValue = Number(price);
    if (!Number.isFinite(priceValue) || priceValue < 0) {
      appToast.warn('Enter a valid price.');
      return;
    }

    setSaving(true);
    try {
      const payload: InventoryUpsertPayload = {
        name: name.trim(),
        sku: sku.trim(),
        price: priceValue,
        quantity: Number(quantity) || 0,
        status,
        vendor: vendor.trim(),
        category: category.trim(),
        emiPlans: TERMS.filter((t) => t in plans).map((t) => ({
          termMonths: t,
          interestRate: Number(plans[t]) || 0,
        })),
        features,
        ...(imageUrl ? { image_url: imageUrl } : {}),
      };

      if (isEdit && id) {
        await inventoryApi.update(id, payload);
        appToast.success(`${payload.name} updated.`);
      } else {
        await inventoryApi.create(payload);
        appToast.success(`${payload.name} added to inventory.`);
      }

      navigate('/admin/inventory');
    } catch (error) {
      appToast.apiError(error, 'Failed to save the product');
    } finally {
      setSaving(false);
    }
  };

  const enabledCount = Object.keys(plans).length;

  if (loading) {
    return (
      <div className="space-y-5 py-6">
        <div className="h-96 animate-pulse rounded-2xl border border-gray-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-5 py-6 pb-28">
      {/* Header */}
      <div className="flex items-start gap-4">
        <button
          onClick={() => navigate('/admin/inventory')}
          aria-label="Back to inventory"
          className="rounded-xl border border-gray-200 bg-white p-2.5 text-gray-600 transition hover:bg-gray-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isEdit ? 'Edit Inventory Item' : 'Add Inventory Item'}
          </h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {isEdit
              ? 'Update this product, its stock and EMI plans.'
              : 'Create a new product with EMI plans and stock details.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left column */}
        <div className="space-y-5 lg:col-span-2">
          {/* Image */}
          <div className={`${cardClass} p-6`}>
            <h2 className="text-base font-bold text-gray-900">Product Image</h2>

            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleUpload(e.target.files?.[0])}
            />

            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
              className="mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-200 py-12 transition hover:border-emerald-400 hover:bg-emerald-50/40 disabled:opacity-60"
            >
              {imageUrl ? (
                <img
                  src={resolveMediaUrl(imageUrl)}
                  alt=""
                  className="h-32 w-32 rounded-xl object-cover"
                />
              ) : (
                <Upload className="h-7 w-7 text-gray-300" />
              )}

              <span className="text-sm font-medium text-gray-700">
                {uploading
                  ? 'Uploading...'
                  : imageUrl
                    ? 'Click to replace image'
                    : 'Click to upload product image'}
              </span>
              <span className="text-xs text-gray-400">JPEG, PNG or WebP • max 5 MB</span>
            </button>
          </div>

          {/* Basic info */}
          <div className={`${cardClass} p-6`}>
            <h2 className="text-base font-bold text-gray-900">Basic Information</h2>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Product Name <span className="text-red-500">*</span>
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. iPhone 15 Pro"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    SKU <span className="text-red-500">*</span>
                  </label>
                  <input
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="e.g. IPHONE-15-PRO"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as InventoryStatus)}
                    className={inputClass}
                  >
                    {STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Pricing */}
          <div className={`${cardClass} p-6`}>
            <h2 className="text-base font-bold text-gray-900">Pricing &amp; Stock</h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Price (NPR) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Quantity</label>
                <input
                  type="number"
                  min={0}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="0"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Classification */}
          <div className={`${cardClass} p-6`}>
            <h2 className="text-base font-bold text-gray-900">Classification</h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Vendor <span className="text-red-500">*</span>
                </label>
                <input
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  placeholder="e.g. Apple"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select category...</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Features */}
          <div className={`${cardClass} p-6`}>
            <h2 className="text-base font-bold text-gray-900">Product Features</h2>

            <div className="mt-4 flex gap-3">
              <input
                value={featureDraft}
                onChange={(e) => setFeatureDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addFeature();
                  }
                }}
                placeholder="Add a feature (e.g. 5G, OLED Display)"
                className={inputClass}
              />
              <button
                type="button"
                onClick={addFeature}
                className="inline-flex flex-shrink-0 items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>

            {features.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {features.map((f) => (
                  <span
                    key={f}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-2.5 py-1.5 text-sm text-gray-700"
                  >
                    {f}
                    <button
                      type="button"
                      onClick={() => setFeatures((list) => list.filter((x) => x !== f))}
                      aria-label={`Remove ${f}`}
                      className="text-gray-400 transition hover:text-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* EMI plans */}
        <div className={`${cardClass} h-fit p-6`}>
          <h2 className="text-base font-bold text-gray-900">EMI Plans</h2>
          <p className="mt-0.5 text-sm text-gray-500">Set interest rates for each enabled term.</p>

          <p className="mt-4 rounded-xl bg-gray-50 p-3 text-xs leading-relaxed text-gray-500">
            Interest rate is charged on the product price. E.g. 5% on Rs. 10,000 = Rs. 500 extra
            total.
          </p>

          <div className="mt-5 space-y-3">
            {TERMS.map((term) => {
              const enabled = term in plans;
              return (
                <div
                  key={term}
                  className={`rounded-xl border p-3 transition ${
                    enabled ? 'border-emerald-200 bg-emerald-50/50' : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-gray-900">{term} Months</span>

                    <button
                      type="button"
                      onClick={() => togglePlan(term)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        enabled
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {enabled ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Enabled
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          Enable
                        </>
                      )}
                    </button>
                  </div>

                  {enabled && (
                    <div className="mt-3 flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        value={plans[term]}
                        onChange={(e) =>
                          setPlans((current) => ({
                            ...current,
                            [term]: Number(e.target.value) || 0,
                          }))
                        }
                        className={`${inputClass} bg-white`}
                      />
                      <span className="text-sm font-semibold text-gray-500">%</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-6 border-t border-gray-100 pt-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Plans enabled
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              {enabledCount === 0 ? 'None' : enabledCount}
            </p>
          </div>
        </div>
      </div>

      {/* Sticky footer */}
      <div className="fixed bottom-0 left-72 right-0 border-t border-gray-200 bg-white px-8 py-4">
        <div className="mx-auto flex max-w-7xl items-center gap-4">
          <button
            onClick={() => navigate('/admin/inventory')}
            className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            Cancel
          </button>

          <button
            onClick={handleSubmit}
            disabled={saving}
            className="inline-flex flex-[2] items-center justify-center gap-2 rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
          >
            <Check className="h-4 w-4" />
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Inventory Item'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddInventoryPage;
