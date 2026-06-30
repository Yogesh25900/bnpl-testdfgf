import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { authApi } from '@/api/auth.api';
import { PhoneInput } from '@/components/PhoneInput';
import { OTPInput } from '@/components/OTPInput';
import sajiloLogo from '@/assets/logo/sajilo-kista-logo.png';
import { appToast } from '@/components/AppToast';
import {
  ShieldCheck, ArrowLeft, Loader2, Clock,
  CreditCard, ShoppingBag, TrendingUp,
} from 'lucide-react';

type LoginStep = 'phone' | 'otp';

const FEATURES = [
  {
    icon: <ShoppingBag size={22} />,
    title: 'Shop Anywhere',
    desc: 'Browse top brands in electronics, fashion, and more. Your favourite stores are all here.',
  },
  {
    icon: <CreditCard size={22} />,
    title: 'Split the Cost',
    desc: 'No more big upfront payments. Split your purchase into manageable monthly instalments.',
  },
  {
    icon: <TrendingUp size={22} />,
    title: 'Grow Your Potential',
    desc: 'Build a positive credit history with every timely payment. Unlock more financial opportunities.',
  },
];

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, setTokens, isAuthenticated, user, hasHydrated } = useAuth();

  const [step, setStep] = useState<LoginStep>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(0);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length !== 10) {
      appToast.error('Please enter a valid 10-digit phone number');
      return;
    }
    setLoading(true);
    try {
      await authApi.requestOtp({ phone });
      appToast.success('OTP sent! Check your phone — it expires in 5 minutes.');
      setStep('otp');
      setTimer(300);
    } catch (err: any) {
      appToast.error(err.response?.data?.message || 'Failed to send OTP. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) {
      appToast.warn('Please enter the complete 6-digit OTP');
      return;
    }
    setLoading(true);
    try {
      const deviceId = localStorage.getItem('device_id') || crypto.randomUUID();
      localStorage.setItem('device_id', deviceId);
      const response = await authApi.verifyOtp({ phone, otp, device_id: deviceId });
      const { data } = response.data;
      setUser(data.user);
      setTokens(data.access_token, data.refresh_token);
      appToast.success('Login successful! Redirecting…');
      setTimeout(() => navigate(data.user?.role === 'admin' ? '/admin' : '/dashboard'), 1500);
    } catch (err: any) {
      appToast.error(err.response?.data?.message || 'Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  React.useEffect(() => {
    if (timer === 60) appToast.warn('OTP expires in 1 minute!', { toastId: 'otp-expiry-warning' });
  }, [timer]);

  React.useEffect(() => {
    if (!hasHydrated || !isAuthenticated) return;
    navigate(user?.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
  }, [hasHydrated, isAuthenticated, navigate, user?.role]);

  const formatTimer = (s: number) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <div className="min-h-screen flex">

      {/* ── Left: form panel ── */}
      <div className="flex flex-1 items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-gray-200 bg-white px-10 py-10 shadow-xl shadow-gray-100">

            {/* Logo inside card */}
            <div className="flex items-center gap-2.5 mb-8">
              <img src={sajiloLogo} alt="" className="h-9 w-9 flex-shrink-0 object-contain" />
              <span className="text-lg font-bold text-gray-900">Sajilo Kishta</span>
            </div>

            {/* ── Phone step ── */}
            {step === 'phone' && (
              <form onSubmit={handleRequestOtp} className="space-y-5">
                <div className="mb-1">
                  <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
                  <p className="mt-1.5 text-sm text-gray-500 leading-relaxed">
                    Securely access your account to manage your payments.
                  </p>
                </div>

                <div>
                  
                  <PhoneInput value={phone} onChange={setPhone} disabled={loading} />
                </div>

                <button
                  type="submit"
                  disabled={loading || phone.length !== 10}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] py-3.5 text-sm font-semibold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {loading
                    ? <><Loader2 size={16} className="animate-spin" /> Sending OTP…</>
                    : 'Send Secure OTP'}
                </button>

                <div className="relative my-1">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-white px-3 text-xs text-gray-400">OR</span>
                  </div>
                </div>

                <p className="text-center text-sm text-gray-500">
                  New to Sajilo Kishta?{' '}
                  <Link to="/register" className="font-semibold text-emerald-600 hover:text-emerald-700 transition-colors">
                    Create Account
                  </Link>
                </p>

                <div className="border-t border-gray-100 pt-5 mt-2 flex justify-between text-xs text-gray-400">
                  <Link to="/support" className="hover:text-gray-600 transition-colors">Privacy Policy</Link>
                  <Link to="/support" className="hover:text-gray-600 transition-colors">Contact Support</Link>
                </div>
              </form>
            )}

            {/* ── OTP step ── */}
            {step === 'otp' && (
              <div className="space-y-5">
                <div className="mb-1">
                  <h1 className="text-2xl font-bold text-gray-900">Verify your phone</h1>
                  <p className="mt-1.5 text-sm text-gray-500 leading-relaxed">
                    A 6-digit code was sent to{' '}
                    <span className="font-semibold text-gray-800">+977 {phone}</span>
                  </p>
                </div>

                <OTPInput value={otp} onChange={setOtp} onComplete={handleVerifyOtp} />

                <button
                  onClick={handleVerifyOtp}
                  disabled={loading || otp.length !== 6}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] py-3.5 text-sm font-semibold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {loading
                    ? <><Loader2 size={16} className="animate-spin" /> Verifying…</>
                    : <><ShieldCheck size={15} /> Verify &amp; Login</>}
                </button>

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => { setStep('phone'); setOtp(''); setTimer(0); }}
                    className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
                  >
                    <ArrowLeft size={14} /> Change number
                  </button>
                  <span className={`flex items-center gap-1.5 text-sm font-semibold tabular-nums ${timer < 60 ? 'text-red-500' : 'text-emerald-600'}`}>
                    <Clock size={13} /> {formatTimer(timer)}
                  </span>
                </div>

                <div className="border-t border-gray-100 pt-5 flex justify-between text-xs text-gray-400">
                  <Link to="/support" className="hover:text-gray-600 transition-colors">Privacy Policy</Link>
                  <Link to="/support" className="hover:text-gray-600 transition-colors">Contact Support</Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Right: brand panel ── */}
      <div className="hidden lg:flex lg:w-[46%] flex-col justify-center bg-[#208564] px-14 py-16 text-white">
        <h1 className="text-4xl font-extrabold leading-tight mb-4">
          Flexible Payments,<br />
          <span className="text-emerald-300">Zero Hassle.</span>
        </h1>
        <p className="text-base font-medium text-white/80 mb-12 leading-relaxed max-w-sm">
          Join 50,000+ Nepalese shoppers using Sajilo Kishta
          to shop now and pay later with ease.
        </p>

        <div className="space-y-6">
          {FEATURES.map(f => (
            <div key={f.title} className="flex items-start gap-4">
              <div className="flex-shrink-0 h-14 w-14 rounded-2xl bg-white/10 flex items-center justify-center">
                {f.icon}
              </div>
              <div>
                <p className="font-bold text-white mb-0.5">{f.title}</p>
                <p className="text-sm text-white/70 leading-relaxed">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
