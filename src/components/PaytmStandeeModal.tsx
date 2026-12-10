'use client';

import React, { useRef } from 'react';
import { Star, Download, Printer, CheckCircle2, ShieldCheck, Sparkles, X } from 'lucide-react';

export interface PaytmStandeeProps {
  isOpen: boolean;
  onClose: () => void;
  shopName: string;
  category?: string;
  city?: string;
  slug: string;
  qrUrl: string;
  rating?: number;
  totalReviews?: string;
}

export default function PaytmStandeeModal({
  isOpen,
  onClose,
  shopName,
  category = 'Restaurant',
  city = 'Mumbai',
  slug,
  qrUrl,
  rating = 4.9,
  totalReviews = '1,250+',
}: PaytmStandeeProps) {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPng = () => {
    if (!qrUrl) return;
    const a = document.createElement('a');
    a.href = qrUrl;
    a.download = `${shopName.toLowerCase().replace(/[^a-z0-9]/g, '-')}-paytm-standee.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl relative my-6">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Official Merchant Counter Standee</span>
            </div>
            <h3 className="font-black text-lg text-slate-900 tracking-tight">
              Paytm-Style Acrylic Standee
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ─────────────────────────────────────────────────────────────
            THE PAYTM / PHONEPE STYLE ACRYLIC TABLETOP STANDEE
            (This is rendered on screen & specifically targeted for printing)
           ───────────────────────────────────────────────────────────── */}
        <div
          id="printable-standee"
          className="bg-white rounded-3xl border-4 border-slate-800 shadow-2xl overflow-hidden max-w-sm mx-auto text-center"
        >
          {/* 1. Curved Royal Header (Paytm/GPay Signature Style) */}
          <div className="bg-gradient-to-br from-[#0a192f] via-[#0f284e] to-[#004b93] text-white p-5 pt-6 relative overflow-hidden">
            {/* Glossy radial highlight */}
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-cyan-400/20 rounded-full blur-xl pointer-events-none"></div>

            {/* Verified Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[10px] font-bold text-cyan-200 tracking-wider uppercase mb-2 shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
              <span>Verified Google Merchant</span>
            </div>

            {/* Clear Bold Business Name */}
            <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-tight text-white uppercase drop-shadow-sm">
              {shopName}
            </h2>
            <p className="text-[11px] text-cyan-200/90 font-medium capitalize mt-0.5">
              {category} • {city}
            </p>

            {/* 2. Directly below Business Name: Official Google Review Rating Badge */}
            <div className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white text-slate-900 shadow-lg text-xs font-black">
              {/* Google G logo */}
              <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  fill="#EA4335"
                />
              </svg>
              <span>{rating.toFixed(1)}</span>
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <span className="text-[10px] text-slate-500 font-semibold">({totalReviews} Reviews)</span>
            </div>
          </div>

          {/* 3. Centerpiece QR Code Card with Decorative Frame */}
          <div className="p-5 bg-gradient-to-b from-slate-50 via-white to-slate-50">
            <div className="bg-white p-3.5 rounded-2xl border-2 border-slate-900 shadow-md inline-block mx-auto relative">
              {/* Corner accent marks */}
              <div className="w-3 h-3 border-t-2 border-l-2 border-emerald-500 absolute -top-1 -left-1"></div>
              <div className="w-3 h-3 border-t-2 border-r-2 border-emerald-500 absolute -top-1 -right-1"></div>
              <div className="w-3 h-3 border-b-2 border-l-2 border-emerald-500 absolute -bottom-1 -left-1"></div>
              <div className="w-3 h-3 border-b-2 border-r-2 border-emerald-500 absolute -bottom-1 -right-1"></div>

              {qrUrl ? (
                <img
                  src={qrUrl}
                  alt="Review QR"
                  className="w-48 h-48 mx-auto object-contain"
                />
              ) : (
                <div className="w-48 h-48 bg-slate-100 rounded-xl animate-pulse"></div>
              )}

              <div className="text-[10px] font-mono font-black text-slate-900 tracking-wider mt-1">
                SCAN WITH ANY PHONE CAMERA
              </div>
            </div>

            {/* 3-Step Action Guide */}
            <div className="grid grid-cols-3 gap-1.5 mt-4 text-[10px] font-bold text-slate-700">
              <div className="bg-slate-100/90 py-1.5 px-1 rounded-xl border border-slate-200">
                1. Scan QR
              </div>
              <div className="bg-amber-50/90 py-1.5 px-1 rounded-xl border border-amber-200 text-amber-800">
                2. Tap 5 Stars ⭐
              </div>
              <div className="bg-emerald-50/90 py-1.5 px-1 rounded-xl border border-emerald-200 text-emerald-800">
                3. Post Review
              </div>
            </div>

            <div className="mt-3 text-[10px] text-slate-400 font-medium">
              Takes only 10 seconds • Powered by QR Review Booster
            </div>
          </div>

          {/* 4. Acrylic Stand Base / Pedestal Style */}
          <div className="bg-slate-900 text-white py-3 px-4 flex items-center justify-between text-xs font-bold border-t border-slate-800">
            <div className="flex items-center gap-1.5">
              {/* Google Logo */}
              <span className="font-extrabold tracking-tight">Review us on</span>
              <span className="text-white font-black bg-white/20 px-1.5 py-0.5 rounded text-[10px]">
                Google
              </span>
            </div>
            <span className="text-[10px] font-mono text-cyan-300">/r/{slug}</span>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="mt-6 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 transition-all transform active:scale-98"
            >
              <Printer className="w-4 h-4" />
              <span>Print Standee Now</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              className="py-3 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 transition-all"
            >
              <Download className="w-4 h-4" />
              <span>Download High-Res PNG</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
          >
            Done &amp; Continue
          </button>
        </div>
      </div>
    </div>
  );
}
