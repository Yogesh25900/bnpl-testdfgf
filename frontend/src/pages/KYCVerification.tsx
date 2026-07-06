import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
  kycApi,
  KycApplication,
  KycApplicationStatus,
  KycIdType,
  KycUserSummary,
} from '@/api/kyc.api';
import { Shield, Upload, FileText, CheckCircle2, Clock, AlertCircle, BadgeCheck, RefreshCw, ArrowRight, Camera, X } from 'lucide-react';
import Swal from 'sweetalert2';

type DocumentKey = 'id_front' | 'id_back' | 'selfie';

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_DOCUMENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];

type KycFormState = {
  full_name: string;
  date_of_birth: string;
  address_line_1: string;
  address_line_2: string;
  ward: string;
  district: string;
  province: string;
  id_type: KycIdType;
  id_number: string;
  id_issued_at: string;
  id_expires_at: string;
};

const defaultFormState: KycFormState = {
  full_name: '',
  date_of_birth: '',
  address_line_1: '',
  address_line_2: '',
  ward: '',
  district: '',
  province: '',
  id_type: 'citizenship',
  id_number: '',
  id_issued_at: '',
  id_expires_at: '',
};

const statusCopy: Record<string, { title: string; description: string; badge: string; icon: React.ReactNode }> = {
  pending: {
    title: 'Start your KYC',
    description: 'Submit your identity details and documents to unlock installment purchases.',
    badge: 'bg-slate-100 text-slate-700',
    icon: <Clock size={16} />,
  },
  // The user entity's KycStatus enum also carries 'submitted', which has no
  // matching application status. Without an entry here the page read .badge off
  // undefined and blanked out for every user in that state.
  submitted: {
    title: 'Awaiting review',
    description: 'Your documents have been received and are queued for manual review.',
    badge: 'bg-blue-100 text-blue-700',
    icon: <Clock size={16} />,
  },
  not_submitted: {
    title: 'Start your KYC',
    description: 'Submit your identity details and documents to unlock installment purchases.',
    badge: 'bg-slate-100 text-slate-700',
    icon: <Clock size={16} />,
  },
  under_review: {
    title: 'Under manual review',
    description: 'Your documents are being checked by the review team. You cannot resubmit until this review completes.',
    badge: 'bg-blue-100 text-blue-700',
    icon: <Clock size={16} />,
  },
  info_required: {
    title: 'More information needed',
    description: 'The review team needs additional details before they can verify your identity. Update your submission and send it again.',
    badge: 'bg-purple-100 text-purple-700',
    icon: <Clock size={16} />,
  },
  verified: {
    title: 'KYC verified',
    description: 'Your account is verified and installment checkout is fully enabled.',
    badge: 'bg-emerald-100 text-emerald-700',
    icon: <CheckCircle2 size={16} />,
  },
  rejected: {
    title: 'KYC rejected',
    description: 'Fix the highlighted issue and submit again to continue.',
    badge: 'bg-red-100 text-red-700',
    icon: <AlertCircle size={16} />,
  },
};

export const KYCVerificationPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [currentApplication, setCurrentApplication] = useState<KycApplication | null>(null);
  const [form, setForm] = useState<KycFormState>(defaultFormState);
  const [idFront, setIdFront] = useState<File | null>(null);
  const [idBack, setIdBack] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [previews, setPreviews] = useState<Partial<Record<DocumentKey, string>>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Object URLs must be revoked or the blobs leak for the life of the page.
  // Revoke only on unmount: keying this on `previews` would revoke URLs that the
  // next render still displays, since unchanged keys carry the same URL across
  // updates. Replaced URLs are revoked in handlePickFile instead.
  const previewsRef = useRef(previews);
  previewsRef.current = previews;
  useEffect(
    () => () => Object.values(previewsRef.current).forEach((url) => url && URL.revokeObjectURL(url)),
    [],
  );

  const handlePickFile = (
    key: DocumentKey,
    setter: (file: File | null) => void,
    file: File | null,
  ) => {
    if (file) {
      if (file.size > MAX_DOCUMENT_BYTES) {
        Swal.fire({ icon: 'warning', title: 'File too large', text: 'Each document must be 5 MB or smaller.' });
        return;
      }
      if (!ALLOWED_DOCUMENT_TYPES.includes(file.type)) {
        Swal.fire({ icon: 'warning', title: 'Unsupported file', text: 'Upload a JPG, PNG, WebP or PDF file.' });
        return;
      }
    }

    setter(file);
    setPreviews((prev) => {
      // Release the URL we are replacing before we lose the reference to it.
      if (prev[key]) URL.revokeObjectURL(prev[key] as string);

      const next = { ...prev };
      // PDFs get a chip instead of a thumbnail, so only images get an object URL.
      if (file && file.type.startsWith('image/')) {
        next[key] = URL.createObjectURL(file);
      } else {
        delete next[key];
      }
      return next;
    });
  };

  const currentStatus = (currentApplication?.status || user?.kyc_status || 'pending') as string;
  // Never index blindly: an unrecognised status must degrade to the start state
  // rather than take the whole page down.
  const statusMeta = statusCopy[currentStatus] ?? statusCopy.pending;
  const canSubmit =
    currentStatus === 'pending' ||
    currentStatus === 'not_submitted' ||
    currentStatus === 'rejected';

  const fileSummary = useMemo(
    () => [
      { label: 'ID front', file: idFront },
      { label: 'ID back', file: idBack },
      { label: 'Selfie', file: selfie },
    ],
    [idFront, idBack, selfie],
  );

  useEffect(() => {
    const loadKyc = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await kycApi.getMyKyc();
        setCurrentApplication(response.current_application);

        // Prefill from the in-flight application if there is one, else fall back
        // to the user's saved profile. The two shapes only partially overlap,
        // so read them as a union of optional fields.
        const source = (response.current_application ||
          response.user) as Partial<KycApplication> & Partial<KycUserSummary>;

        setForm({
          full_name: source.full_name || user?.full_name || '',
          date_of_birth: source.date_of_birth || user?.date_of_birth || '',
          address_line_1: source.address_line_1 || '',
          address_line_2: source.address_line_2 || '',
          ward: source.ward || source.address_ward || user?.address_ward || '',
          district: source.district || source.address_district || user?.address_district || '',
          province: source.province || '',
          id_type: source.id_type || 'citizenship',
          id_number: source.id_number || '',
          id_issued_at: source.id_issued_at || '',
          id_expires_at: source.id_expires_at || '',
        });

        if (response.user) {
          setUser({ ...(user || ({} as any)), ...response.user });
        }
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Unable to load KYC status.');
      } finally {
        setLoading(false);
      }
    };

    loadKyc();
  }, [setUser]);

  const updateField = (field: keyof KycFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!idFront || !idBack || !selfie) {
      Swal.fire({ icon: 'warning', title: 'Missing documents', text: 'Please upload ID front, ID back, and a selfie.' });
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => formData.append(key, value));
      formData.append('id_front', idFront);
      formData.append('id_back', idBack);
      formData.append('selfie', selfie);

      const response = await kycApi.submitKyc(formData);
      setCurrentApplication(response.current_application);
      setUser({ ...(user || ({} as any)), ...response.user });
      Swal.fire({ icon: 'success', title: 'KYC submitted', text: 'Your documents are now under manual review.', timer: 1800, showConfirmButton: false });
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Unable to submit KYC right now.';
      setError(Array.isArray(message) ? message.join(', ') : message);
    } finally {
      setSubmitting(false);
    }
  };

  const statusMessage = currentStatus === 'verified'
    ? 'Installment checkout is unlocked.'
    : currentStatus === 'rejected'
    ? `You can resubmit after fixing the issue${currentApplication?.rejection_reason ? `: ${currentApplication.rejection_reason}` : ''}.`
    : 'We will review your submission manually and update your status.';

  if (loading) {
    return (
      <div className="min-h-full bg-gradient-to-br from-slate-50 via-emerald-50/40 to-sajilo-canvas flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 px-6 py-5 flex items-center gap-3 text-gray-700">
          <RefreshCw className="animate-spin" size={18} />
          Loading KYC status...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-emerald-50/40 to-sajilo-canvas py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-50 to-transparent pointer-events-none" />
          <div className="relative flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-emerald-50 text-emerald-700">
                <Shield size={14} />
                Identity verification
              </div>
              <h1 className="mt-3 text-3xl font-bold text-gray-900">Complete your KYC</h1>
              <p className="text-sm text-gray-500 mt-1">Submit your identity and document set once, then reuse the verified profile across the app.</p>
            </div>

            <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-semibold ${statusMeta.badge}`}>
              {statusMeta.icon}
              {statusMeta.title}
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-gray-100 bg-gray-50 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <p className="text-sm text-gray-700">{statusMessage}</p>
            {currentStatus === 'verified' ? (
              <button onClick={() => navigate('/shop')} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">
                Go to Shop <ArrowRight size={16} />
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 text-sm text-gray-500">
                <BadgeCheck size={16} />
                Manual review only
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-700 text-sm flex items-start gap-3">
            <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_0.9fr] gap-6">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">KYC submission form</h2>
              <p className="text-sm text-gray-500 mt-1">Enter the same legal identity details that match your documents.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Full name</label>
                <input
                  value={form.full_name}
                  onChange={(e) => updateField('full_name', e.target.value)}
                  disabled={!canSubmit}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Date of birth</label>
                <input
                  type="date"
                  value={form.date_of_birth}
                  onChange={(e) => updateField('date_of_birth', e.target.value)}
                  disabled={!canSubmit}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-gray-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Address line 1</label>
              <input
                value={form.address_line_1}
                onChange={(e) => updateField('address_line_1', e.target.value)}
                disabled={!canSubmit}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-gray-100"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Address line 2</label>
              <input
                value={form.address_line_2}
                onChange={(e) => updateField('address_line_2', e.target.value)}
                disabled={!canSubmit}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-gray-100"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Ward</label>
                <input
                  value={form.ward}
                  onChange={(e) => updateField('ward', e.target.value)}
                  disabled={!canSubmit}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">District</label>
                <input
                  value={form.district}
                  onChange={(e) => updateField('district', e.target.value)}
                  disabled={!canSubmit}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Province</label>
                <input
                  value={form.province}
                  onChange={(e) => updateField('province', e.target.value)}
                  disabled={!canSubmit}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-gray-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">ID type</label>
                <select
                  value={form.id_type}
                  onChange={(e) => updateField('id_type', e.target.value as KycIdType)}
                  disabled={!canSubmit}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-gray-100"
                >
                  <option value="citizenship">Citizenship</option>
                  <option value="passport">Passport</option>
                  <option value="driving_license">Driving license</option>
                  <option value="national_id">National ID</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">ID number</label>
                <input
                  value={form.id_number}
                  onChange={(e) => updateField('id_number', e.target.value)}
                  disabled={!canSubmit}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-gray-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">ID issue date</label>
                <input
                  type="date"
                  value={form.id_issued_at}
                  onChange={(e) => updateField('id_issued_at', e.target.value)}
                  disabled={!canSubmit}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">ID expiry date</label>
                <input
                  type="date"
                  value={form.id_expires_at}
                  onChange={(e) => updateField('id_expires_at', e.target.value)}
                  disabled={!canSubmit}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-gray-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Documents</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {([
                  { key: 'id_front', label: 'ID front', icon: FileText, accept: '.jpg,.jpeg,.png,.webp,.pdf', setter: setIdFront, file: idFront },
                  { key: 'id_back', label: 'ID back', icon: FileText, accept: '.jpg,.jpeg,.png,.webp,.pdf', setter: setIdBack, file: idBack },
                  { key: 'selfie', label: 'Selfie', icon: Camera, accept: '.jpg,.jpeg,.png,.webp', setter: setSelfie, file: selfie },
                ] as const).map(({ key, label, icon: Icon, accept, setter, file }) => {
                  const preview = previews[key];

                  return (
                    <label
                      key={key}
                      className={`group relative rounded-2xl border-2 border-dashed p-4 transition ${
                        canSubmit
                          ? 'cursor-pointer border-gray-300 hover:border-emerald-400 hover:bg-emerald-50/40'
                          : 'cursor-not-allowed border-gray-200 bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-gray-600">
                          <Icon size={18} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900">{label}</p>
                          <p className="text-xs text-gray-500">
                            {accept.includes('pdf') ? 'JPG, PNG, WebP or PDF' : 'JPG, PNG or WebP'}
                          </p>
                        </div>
                      </div>

                      <input
                        type="file"
                        accept={accept}
                        disabled={!canSubmit}
                        className="hidden"
                        onChange={(e) => handlePickFile(key, setter, e.target.files?.[0] || null)}
                      />

                      {/* Preview area — an image thumbnail, a PDF chip, or the empty prompt. */}
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                        {preview ? (
                          <img src={preview} alt={`${label} preview`} className="h-full w-full object-cover" />
                        ) : file ? (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-gray-500">
                            <FileText size={26} />
                            <span className="px-2 text-center text-xs font-medium">PDF selected</span>
                          </div>
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-gray-400">
                            <Upload size={22} />
                            <span className="text-xs font-medium">Click to upload</span>
                          </div>
                        )}
                      </div>

                      {file && (
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <p className="truncate text-xs text-gray-600" title={file.name}>
                            {file.name}
                          </p>
                          {canSubmit && (
                            <button
                              type="button"
                              onClick={(e) => {
                                // The wrapping <label> would otherwise re-open the picker.
                                e.preventDefault();
                                e.stopPropagation();
                                handlePickFile(key, setter, null);
                              }}
                              className="flex-shrink-0 rounded-lg p-1 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                              title={`Remove ${label}`}
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
              <div className="text-xs text-gray-500 space-y-1">
                <p>Documents are stored securely for manual review.</p>
                <p>After approval, installment checkout is unlocked automatically.</p>
              </div>
              <button
                type="submit"
                disabled={!canSubmit || submitting}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                <Upload size={16} />
                {submitting ? 'Submitting...' : currentStatus === 'rejected' ? 'Resubmit KYC' : 'Submit KYC'}
              </button>
            </div>
          </form>

          <aside className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="font-bold text-gray-900 mb-4">Current status</h3>
              <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold ${statusMeta.badge}`}>
                {statusMeta.icon}
                {statusMeta.title}
              </div>
              <p className="text-sm text-gray-500 mt-4">{statusMessage}</p>
              {currentApplication?.submitted_at && (
                <p className="text-xs text-gray-400 mt-3">Submitted at {new Date(currentApplication.submitted_at).toLocaleString()}</p>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="font-bold text-gray-900 mb-4">Selected files</h3>
              <div className="space-y-3">
                {fileSummary.map(({ label, file }) => (
                  <div key={label} className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{label}</p>
                      <p className="text-xs text-gray-500">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'No file selected'}</p>
                    </div>
                    <span className={`text-xs font-semibold ${file ? 'text-emerald-600' : 'text-gray-400'}`}>
                      {file ? 'Ready' : 'Missing'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="font-bold text-gray-900 mb-4">What to expect</h3>
              <ul className="space-y-3 text-sm text-gray-600">
                <li className="flex gap-2"><span className="text-emerald-600 font-bold">•</span><span>Manual review usually completes within one business day.</span></li>
                <li className="flex gap-2"><span className="text-emerald-600 font-bold">•</span><span>Rejected submissions can be corrected and resubmitted.</span></li>
                <li className="flex gap-2"><span className="text-emerald-600 font-bold">•</span><span>Verified users can use EMI checkout across the app.</span></li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};