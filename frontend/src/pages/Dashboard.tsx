import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ProfileStepper } from '@/components/ProfileStepper';
import { usersApi } from '@/api/users.api';
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Clock,
  FileText,
  ImageIcon,
  Upload,
  X,
  Zap,
  TrendingUp,
  Phone,
  BadgeCheck,
  ArrowRight,
  Star,
} from 'lucide-react';

interface Step {
  id: number;
  name: string;
  description: string;
  completed: boolean;
  current: boolean;
}

export const DashboardPage: React.FC = () => {
  const { user, setUser } = useAuth();
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [kycMessage, setKycMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const profileSteps: Step[] = [
    {
      id: 1,
      name: 'Phone Verified',
      description: 'OTP verified',
      completed: true,
      current: false,
    },
    {
      id: 2,
      name: 'Profile',
      description: 'Basic info',
      completed: !!user?.full_name,
      current: !user?.full_name,
    },
    {
      id: 3,
      name: 'Email',
      description: 'Email address',
      completed: !!user?.email,
      current: !!user?.email && !user?.full_name,
    },
    {
      id: 4,
      name: 'KYC',
      description: 'Identity verification',
      completed: user?.kyc_status === 'verified',
      current: user?.kyc_status === 'pending' || user?.kyc_status === 'submitted',
    },
  ];

  const completionPercentage = Math.round(
    (profileSteps.filter((s) => s.completed).length / profileSteps.length) * 100
  );

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setUploadedFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files).filter((f) =>
      ['image/jpeg', 'application/pdf'].includes(f.type)
    );
    setUploadedFiles((prev) => [...prev, ...files]);
  };

  const removeFile = (i: number) =>
    setUploadedFiles((prev) => prev.filter((_, idx) => idx !== i));

  const handleKycUpload = async () => {
    if (uploadedFiles.length === 0) {
      setKycMessage('Please select documents to upload.');
      return;
    }

    setIsUploading(true);
    setKycMessage('');

    try {
      const updated = await usersApi.uploadKyc(uploadedFiles);
      setUser({
        ...(user || ({} as any)),
        ...updated,
      });
      setUploadedFiles([]);
      setKycMessage('Documents submitted. We will review them shortly.');
    } catch (error) {
      setKycMessage('Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    const loadUser = async () => {
      try {
        const data = await usersApi.getMe();
        setUser({
          ...(user || ({} as any)),
          ...data,
        });
      } catch (error) {
        // Ignore fetch errors to avoid blocking dashboard UI.
      }
    };

    loadUser();
  }, [setUser]);

  /* ── Helpers ── */
  const trustScore = user?.trust_score ?? 0;
  const trustLabel =
    trustScore >= 80 ? 'Excellent' : trustScore >= 60 ? 'Good' : trustScore >= 40 ? 'Fair' : 'Building';

  const trustRingColor =
    trustScore >= 80
      ? '#10b981'
      : trustScore >= 60
      ? '#3b82f6'
      : trustScore >= 40
      ? '#f59e0b'
      : '#ef4444';

  const kycIcon = () => {
    switch (user?.kyc_status) {
      case 'verified':
        return <ShieldCheck size={22} className="text-emerald-500" />;
      case 'submitted':
      case 'under_review':
        return <Clock size={22} className="text-amber-500" />;
      case 'rejected':
        return <ShieldX size={22} className="text-red-500" />;
      default:
        return <ShieldAlert size={22} className="text-gray-400" />;
    }
  };

  const kycBadge = () => {
    const map: Record<string, { bg: string; text: string; label: string }> = {
      verified: { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', label: 'Verified' },
      submitted: { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', label: 'Submitted' },
      under_review: { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-700', label: 'Under Review' },
      rejected: { bg: 'bg-red-50 border-red-200', text: 'text-red-700', label: 'Rejected' },
    };
    const key = user?.kyc_status ?? 'pending';
    const style = map[key] ?? { bg: 'bg-gray-50 border-gray-200', text: 'text-gray-600', label: 'Pending' };
    return (
      <span className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full border ${style.bg} ${style.text}`}>
        {style.label}
      </span>
    );
  };

  const circumference = 2 * Math.PI * 45;
  const dashOffset = circumference - (trustScore / 100) * circumference;

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-emerald-50/40 to-sajilo-canvas">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">

        {/* ── Hero Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-sajilo-emerald to-emerald-500 p-7 shadow-xl shadow-emerald-900/20">
          {/* Decorative blobs */}
          <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-white/5 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-emerald-300/10 blur-2xl pointer-events-none" />
          {/* Grid pattern */}
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-emerald-100 text-sm font-medium mb-1">Good to see you</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                {user?.full_name || 'Guest'}
              </h2>
              <p className="text-emerald-100 text-sm mt-1">
                Your BNPL journey is{' '}
                <span className="text-white font-semibold">{completionPercentage}% complete</span>
              </p>
            </div>

            {/* Quick stats pill */}
            <div className="flex gap-3 flex-wrap">
              <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 backdrop-blur-sm">
                {/* <Zap size={15} className="text-yellow-300" fill="currentColor" /> */}
                <div>
                  <p className="text-[10px] text-emerald-100 uppercase tracking-widest font-bold">Trust</p>
                  <p className="text-white font-bold text-base leading-none">{trustScore}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 backdrop-blur-sm">
                {/* <Star size={15} className="text-amber-300" fill="currentColor" /> */}
                <div>
                  <p className="text-[10px] text-emerald-100 uppercase tracking-widest font-bold">Status</p>
                  <p className="text-white font-bold text-base leading-none capitalize">
                    {user?.kyc_status ?? 'Pending'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Progress bar */}
          <div className="relative z-10 mt-6">
            <div className="flex items-center justify-between mb-2 text-xs text-emerald-100">
              <span>Profile Completion</span>
              <span className="font-bold text-white">{completionPercentage}%</span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-200 to-white rounded-full transition-all duration-1000"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* ── Profile Stepper ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Setup Checklist</h3>
              <p className="text-sm text-gray-400 mt-0.5">Complete all steps to unlock full benefits</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-extrabold text-emerald-600">{completionPercentage}%</p>
              <p className="text-xs text-gray-400">Done</p>
            </div>
          </div>
          <ProfileStepper steps={profileSteps} />
        </div>

        {/* ── Stats Grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

          {/* Trust Score */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col items-center gap-4 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between w-full">
              <p className="text-sm font-semibold text-gray-500">Trust Score</p>
              <TrendingUp size={16} className="text-emerald-400" />
            </div>

            {/* SVG ring */}
            <div className="relative w-28 h-28">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="45" fill="none" stroke="#e5e7eb" strokeWidth="9" />
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke={trustRingColor}
                  strokeWidth="9"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 1s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-2xl font-extrabold text-gray-900">{trustScore}</p>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{trustLabel}</p>
              </div>
            </div>

            <div className="w-full bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-400">
                <span className="font-semibold text-gray-700">{100 - trustScore} pts</span> to Excellent
              </p>
            </div>
          </div>

          {/* KYC Status */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col gap-4 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-500">KYC Status</p>
              {kycIcon()}
            </div>

            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                {kycBadge()}
              </div>
              <p className="text-xs text-gray-400 mt-2">
                {user?.kyc_status === 'verified'
                  ? 'All documents verified. You have maximum limits unlocked.'
                  : user?.kyc_status === 'submitted' || user?.kyc_status === 'under_review'
                  ? 'Your documents are being reviewed. We\'ll notify you soon.'
                  : 'Upload your documents to complete identity verification.'}
              </p>
            </div>

            {user?.kyc_status !== 'verified' && user?.kyc_status !== 'submitted' && user?.kyc_status !== 'under_review' && (
              <button className="flex items-center gap-2 text-xs font-semibold text-emerald-600 hover:text-emerald-800 transition-colors group">
                Start KYC <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
              </button>
            )}
          </div>

          {/* Phone */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col gap-4 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-500">Phone Number</p>
              <Phone size={16} className="text-emerald-400" />
            </div>

            <p className="text-2xl font-bold text-gray-900 font-mono tracking-wide">{user?.phone || '—'}</p>

            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">
              <BadgeCheck size={15} className="text-emerald-500 flex-shrink-0" />
              <p className="text-xs font-semibold text-emerald-700">Verified & Secure</p>
            </div>
          </div>
        </div>

        {/* ── KYC Status / CTA ── */}
        {user?.kyc_status !== 'verified' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h3 className="text-lg font-bold text-gray-900">KYC verification</h3>
                <p className="text-sm text-gray-400 mt-0.5">
                  {user?.kyc_status === 'rejected'
                    ? 'Your previous submission was rejected. Fix the issue and resubmit.'
                    : user?.kyc_status === 'under_review'
                    ? 'Your documents are under manual review.'
                    : 'Complete KYC to unlock installments and higher limits.'}
                </p>
              </div>
              <ShieldAlert size={22} className={user?.kyc_status === 'rejected' ? 'text-red-400' : 'text-amber-400'} />
            </div>

            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {user?.kyc_status === 'rejected' ? 'Resubmit your KYC' : 'Open the KYC form'}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Name, address, ID number, and document uploads are all handled in the dedicated KYC flow.
                </p>
              </div>
              <Link
                to="/kyc"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition-colors"
              >
                <Upload size={16} />
                {user?.kyc_status === 'rejected' ? 'Resubmit KYC' : 'Continue KYC'}
              </Link>
            </div>

            {user?.kyc_rejection_reason && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <span className="font-semibold">Reason:</span> {user.kyc_rejection_reason}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};