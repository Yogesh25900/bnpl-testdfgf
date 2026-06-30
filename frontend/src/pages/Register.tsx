import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Clock,
  CreditCard,
  Phone as PhoneIcon,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { authApi } from '@/api/auth.api';
import { PhoneInput } from '@/components/PhoneInput';
import { OTPInput } from '@/components/OTPInput';
import logo from '@/assets/logo/sajilo-kista-logo.png';

type RegisterStep = 'phone' | 'otp' | 'details';

const STEPS: { key: RegisterStep; label: string }[] = [
  { key: 'phone', label: 'Phone' },
  { key: 'otp', label: 'Verify' },
  { key: 'details', label: 'Profile' },
];

const BENEFITS = [
  {
    icon: ShoppingBag,
    title: 'Shop Anywhere',
    body: 'Browse top brands in electronics, fashion, and more. Your favourite stores are all here.',
  },
  {
    icon: CreditCard,
    title: 'Split the Cost',
    body: 'No more big upfront payments. Split your purchase into manageable monthly instalments.',
  },
  {
    icon: TrendingUp,
    title: 'Grow Your Potential',
    body: 'Build a positive credit history with every timely payment. Unlock more financial opportunities.',
  },
];

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, setTokens } = useAuth();

  const [step, setStep] = useState<RegisterStep>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(0);

  const currentIndex = STEPS.findIndex((s) => s.key === step);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!phone || phone.length !== 10) {
        throw new Error('Please enter a valid 10-digit phone number');
      }

      await authApi.requestOtp({ phone });
      setSuccess('OTP sent to your phone! Expires in 5 minutes.');
      setStep('otp');
      setTimer(300);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError('');
    setLoading(true);

    try {
      if (!otp || otp.length !== 6) {
        throw new Error('Please enter a valid 6-digit OTP');
      }

      // The OTP is checked server-side as part of register(); this step just
      // gates the UI so the user completes their profile before submitting.
      setSuccess('OTP verified! Please enter your details.');
      setStep('details');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to verify OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!fullName || fullName.trim().length < 2) {
        throw new Error('Please enter a valid full name');
      }

      const deviceId = localStorage.getItem('device_id') || crypto.randomUUID();
      localStorage.setItem('device_id', deviceId);

      const response = await authApi.register({
        phone,
        otp,
        full_name: fullName,
        email: email || undefined,
        device_id: deviceId,
      });

      const { data } = response.data;
      setUser(data.user);
      setTokens(data.access_token, data.refresh_token);

      setSuccess('Account created successfully!');
      setTimeout(() => navigate(data.user?.role === 'admin' ? '/admin' : '/dashboard'), 1500);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  const changeNumber = () => {
    setStep('phone');
    setOtp('');
    setError('');
    setSuccess('');
    setTimer(0);
  };

  React.useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 lg:p-8">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-3xl bg-white shadow-xl lg:grid-cols-2">
        {/* ---------------------------------------------------------------- */}
        {/* Left: the form                                                   */}
        {/* ---------------------------------------------------------------- */}
        <div className="flex items-center justify-center p-8 sm:p-12">
          <div className="w-full max-w-sm">
            {/* Brand */}
            <div className="mb-8 flex items-center gap-3">
              <img src={logo} alt="" className="h-10 w-10 rounded-xl object-contain" />
              <span className="text-xl font-bold text-gray-900">Sajilo Kishta</span>
            </div>

            {/* Stepper */}
            <div className="mb-10 flex items-center">
              {STEPS.map((s, index) => {
                const isDone = index < currentIndex;
                const isActive = index === currentIndex;

                return (
                  <React.Fragment key={s.key}>
                    <div className="flex flex-shrink-0 items-center gap-2">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition ${
                          isDone
                            ? 'bg-emerald-500 text-white'
                            : isActive
                              ? 'bg-gray-900 text-white'
                              : 'bg-gray-100 text-gray-400'
                        }`}
                      >
                        {isDone ? <Check className="h-4 w-4" /> : index + 1}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          isActive ? 'text-gray-900' : 'text-gray-400'
                        }`}
                      >
                        {s.label}
                      </span>
                    </div>

                    {index < STEPS.length - 1 && (
                      <span
                        className={`mx-3 h-px flex-1 ${isDone ? 'bg-emerald-500' : 'bg-gray-200'}`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Step 1 — phone */}
            {step === 'phone' && (
              <form onSubmit={handleRequestOtp} className="space-y-6">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">Get started</h1>
                  <p className="mt-2 text-sm text-gray-500">
                    Create your account with just your phone number.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-900">
                    Phone Number
                  </label>
                  <PhoneInput
                    value={phone}
                    onChange={setPhone}
                    disabled={loading}
                    error={error && step === 'phone' ? error : undefined}
                  />
                </div>

                {success && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                    {success}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading || !phone || phone.length !== 10}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  <PhoneIcon className="h-4 w-4" />
                  {loading ? 'Sending OTP...' : 'Send Secure OTP'}
                </button>

                <div className="flex items-center gap-4">
                  <span className="h-px flex-1 bg-gray-200" />
                  <span className="text-xs font-medium text-gray-400">OR</span>
                  <span className="h-px flex-1 bg-gray-200" />
                </div>

                <p className="text-center text-sm text-gray-500">
                  Already have an account?{' '}
                  <Link to="/login" className="font-semibold text-emerald-600 hover:underline">
                    Sign In
                  </Link>
                </p>
              </form>
            )}

            {/* Step 2 — verify */}
            {step === 'otp' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">Verify your phone</h1>
                  <p className="mt-2 text-sm text-gray-500">
                    A 6-digit code was sent to{' '}
                    <span className="font-semibold text-gray-900">+977 {phone}</span>
                  </p>
                </div>

                <OTPInput value={otp} onChange={setOtp} onComplete={handleVerifyOtp} />

                {error && (
                  <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    {error}
                  </p>
                )}

                <button
                  onClick={handleVerifyOtp}
                  disabled={loading || otp.length !== 6}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {loading ? 'Verifying...' : 'Verify OTP'}
                </button>

                <div className="flex items-center justify-between">
                  <button
                    onClick={changeNumber}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition hover:text-gray-900"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Change number
                  </button>

                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
                    <Clock className="h-4 w-4" />
                    {formatTimer(timer)}
                  </span>
                </div>
              </div>
            )}

            {/* Step 3 — profile */}
            {step === 'details' && (
              <form onSubmit={handleRegister} className="space-y-6">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">Complete your profile</h1>
                  <p className="mt-2 text-sm text-gray-500">
                    Just a couple of details and you&apos;re all set.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-900">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={loading}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-900">
                    Email <span className="font-normal text-gray-400">(optional)</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 disabled:opacity-60"
                  />
                </div>

                {error && (
                  <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading || !fullName || fullName.trim().length < 2}
                  className="w-full rounded-xl bg-emerald-600 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  {loading ? 'Creating account...' : 'Create Account'}
                </button>
              </form>
            )}

            {/* Footer */}
            <div className="mt-10 flex items-center justify-between border-t border-gray-100 pt-5 text-xs text-gray-400">
              <Link to="/" className="transition hover:text-gray-600">
                Privacy Policy
              </Link>
              <Link to="/support" className="transition hover:text-gray-600">
                Contact Support
              </Link>
            </div>
          </div>
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Right: marketing panel                                           */}
        {/* ---------------------------------------------------------------- */}
        <div className="hidden bg-emerald-700 p-12 lg:flex lg:flex-col lg:justify-center">
          <h2 className="text-5xl font-bold leading-tight text-white">
            Start Your Journey
            <br />
            <span className="text-emerald-300">to Smarter Spending.</span>
          </h2>

          <p className="mt-6 max-w-md text-base leading-relaxed text-emerald-50/90">
            Sign up in minutes. No credit card needed. Just your phone number to get started.
          </p>

          <div className="mt-12 space-y-8">
            {BENEFITS.map(({ icon: Icon, title, body }) => (
              <div key={title} className="flex gap-4">
                <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <Icon className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{title}</h3>
                  <p className="mt-1 max-w-sm text-sm leading-relaxed text-emerald-50/80">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
