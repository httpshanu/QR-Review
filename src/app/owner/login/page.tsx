'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, AlertCircle } from 'lucide-react';
import Logo from '@/components/Logo';

export default function OwnerLoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('9876543210');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [otp, setOtp] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length < 10) return;
    setLoading(true);
    setError('');
    setDevOtpHint(null);

    try {
      const res = await fetch('/api/auth/owner/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data?.error || 'Could not send OTP');
        setLoading(false);
        return;
      }
      if (data.devOtp) {
        setDevOtpHint(data.devOtp);
        setOtp(data.devOtp);
      }
      setStep('otp');
      setLoading(false);
    } catch {
      setError('Network error while requesting OTP');
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length < 6) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/owner/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data?.error || 'Invalid or expired OTP');
        setLoading(false);
        return;
      }
      router.push('/owner');
      router.refresh();
    } catch {
      setError('Network error while verifying OTP');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-emerald-600 p-8 text-white text-center">
          <div className="mb-4 flex justify-center">
            <Logo variant="dark" />
          </div>
          <h1 className="text-xl font-black text-white tracking-tight">Shop Owner Portal</h1>
          <p className="text-emerald-100 text-xs mt-1">
            Manage your review QR code, subscriptions, and customer reviews
          </p>
        </div>

        <div className="p-8 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Registered Mobile Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 font-semibold text-sm">
                    +91
                  </div>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-slate-900 font-semibold text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Enter the registered mobile number associated with your business
                </p>
              </div>

              <button
                type="submit"
                disabled={loading || phone.length < 10}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2"
              >
                {loading ? (
                  <span>Sending verification code...</span>
                ) : (
                  <>
                    <span>Request Verification Code</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="text-center text-xs text-slate-500 pt-1">
                New business?{' '}
                <Link href="/signup" className="text-emerald-600 font-bold hover:underline">
                  Start 14-day free trial
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Enter 6-Digit OTP Code
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('phone');
                      setError('');
                    }}
                    className="text-xs text-blue-600 font-medium hover:underline"
                  >
                    Change Number
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="6-digit OTP"
                    className="w-full text-center tracking-widest text-xl font-bold py-3 bg-slate-50 border border-slate-300 rounded-2xl text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 mt-2">
                  <span>OTP sent to +91 {phone}</span>
                  {devOtpHint && (
                    <span className="text-emerald-600 font-semibold">Dev OTP: {devOtpHint}</span>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || otp.length < 6}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2"
              >
                {loading ? 'Verifying OTP...' : 'Verify & Access Dashboard'}
              </button>
            </form>
          )}
        </div>

        <div className="bg-slate-50 p-4 text-center border-t border-slate-100 text-xs text-slate-400">
          Super administrator access?{' '}
          <Link href="/admin/login" className="text-blue-600 font-semibold hover:underline">
            Admin Login
          </Link>
        </div>
      </div>
    </div>
  );
}
