'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';
import {
  QrCode,
  Star,
  Copy,
  Store,
  ArrowRight,
  Zap,
  Play,
  Rocket,
  Infinity as InfinityIcon,
  Cpu,
  BarChart3,
  Bell,
  ShieldCheck,
  Utensils,
  Scissors,
  Stethoscope,
  ShoppingBag,
  MoreHorizontal,
  Youtube,
  Linkedin,
  Instagram,
  Check,
} from 'lucide-react';

export default function LandingPage() {
  const [selectedRating] = useState<number>(5);
  const [copied, setCopied] = useState<boolean>(false);

  const sampleReviewText =
    'Delicious food, excellent service and a cozy ambience. Highly recommended!';

  const handleCopyReview = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(sampleReviewText);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 3500);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-emerald-500 selection:text-white">
      {/* ─────────────────────────────────────────────────────────
          1. NAVBAR (Exact match to reference)
         ───────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center">
            <Logo variant="light" />
          </Link>

          {/* Navigation links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
            <a href="#how-it-works" className="hover:text-emerald-600 transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-emerald-600 transition-colors">
              Features
            </a>
            <a href="#pricing" className="hover:text-emerald-600 transition-colors">
              Pricing
            </a>
            <a href="#faqs" className="hover:text-emerald-600 transition-colors">
              FAQs
            </a>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-3">
            <Link
              href="/owner/login"
              className="px-4 py-2 text-xs font-bold text-slate-700 hover:text-emerald-600 rounded-full border border-slate-200 hover:border-emerald-500 transition-all"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-full shadow-md shadow-emerald-600/20 transition-all flex items-center gap-1.5"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────
          2. HERO SECTION
         ───────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-10 sm:pt-14 pb-16 bg-gradient-to-b from-emerald-50/40 via-white to-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Content */}
            <div className="lg:col-span-6 space-y-6 text-left">
              {/* Green Pill Badge */}
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                <Zap className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" />
                <span>Get More Google Reviews</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-5xl font-black text-slate-900 leading-[1.15] tracking-tight">
                Scan QR, rate stars,
                <br />
                review is ready &ndash;
                <br />
                Post on Google
                <br />
                <span className="text-emerald-600">in 10 seconds.</span>
              </h1>

              {/* Description */}
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg">
                QR Review Booster is a smart customer review platform that makes collecting
                5-star Google reviews effortless, instant, and hassle-free for your business.
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  href="/r/k9x2mq7b"
                  className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full font-bold text-sm shadow-lg shadow-emerald-600/25 transition-all flex items-center gap-2 transform active:scale-95"
                >
                  <span>Get Started Free</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <a
                  href="#how-it-works"
                  className="px-5 py-3.5 bg-white hover:bg-slate-50 text-slate-800 rounded-full font-bold text-sm border border-slate-200 shadow-xs transition-all flex items-center gap-2"
                >
                  <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-slate-700">
                    <Play className="w-2.5 h-2.5 fill-slate-700 ml-0.5" />
                  </div>
                  <span>Watch Demo</span>
                </a>
              </div>

              {/* 3 Checkpoints */}
              <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-bold text-slate-600">
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </div>
                  <span>Permanent QR Code</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </div>
                  <span>AI-Powered Review Text</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </div>
                  <span>Easy Dashboard</span>
                </div>
              </div>
            </div>

            {/* Right Hero Visual Mockup: Phone + Tabletop Standee */}
            <div className="lg:col-span-6 flex items-center justify-center relative">
              {/* Background ambient glow */}
              <div className="absolute inset-0 bg-emerald-400/10 filter blur-3xl rounded-full"></div>

              <div className="relative flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 w-full max-w-lg">
                {/* 1. Phone Mockup Card */}
                <div className="w-64 bg-slate-900 p-2.5 rounded-[2.5rem] shadow-2xl border-4 border-slate-800 transform sm:-rotate-2 transition-transform hover:rotate-0">
                  {/* Phone Screen */}
                  <div className="bg-white rounded-[2rem] overflow-hidden text-center text-slate-900 pb-4 shadow-inner">
                    {/* Top Status Bar */}
                    <div className="px-5 pt-2 pb-1 flex justify-between items-center text-[10px] text-slate-400 font-semibold">
                      <span>9:41</span>
                      <div className="flex items-center gap-1">
                        <span>●●●</span>
                      </div>
                    </div>

                    {/* Small Storefront Logo */}
                    <div className="pt-2 pb-1">
                      <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto border border-emerald-100 text-emerald-600 shadow-xs">
                        <Store className="w-6 h-6" />
                      </div>
                      <h4 className="font-bold text-xs text-slate-900 mt-1">Rama&apos;s Restaurant</h4>
                      <p className="text-[10px] text-slate-400 font-medium">📍 Mumbai</p>
                    </div>

                    {/* Question & Stars */}
                    <div className="px-4 py-1.5">
                      <p className="text-[11px] font-bold text-slate-800">How was your experience?</p>
                      <div className="flex justify-center gap-1 mt-1 text-amber-400">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${s <= selectedRating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                              }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Review Bubble */}
                    <div className="mx-3 my-1.5 p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl text-left text-[10px] text-slate-700 leading-tight">
                      Delicious food, excellent service and a cozy ambience. Highly recommended!
                    </div>

                    {/* CTA Button */}
                    <div className="px-3">
                      <button
                        type="button"
                        onClick={handleCopyReview}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-bold shadow-sm flex items-center justify-center gap-1 transition-all"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copied ? 'Copied!' : 'Copy & Post on Google'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* 2. Standee Mockup Card (A-Frame Tabletop Standee) */}
                <div className="w-56 bg-white rounded-2xl p-4 shadow-xl border border-slate-200 text-center transform sm:rotate-2 hover:rotate-0 transition-transform">
                  <div className="text-[11px] font-extrabold text-slate-800 leading-tight">
                    Scan &amp; Give Your Review
                  </div>

                  {/* QR Code Graphic */}
                  <div className="my-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-100 inline-block shadow-inner">
                    <div className="w-28 h-28 mx-auto flex items-center justify-center bg-white p-1 rounded-lg border border-slate-200">
                      <QrCode className="w-24 h-24 text-slate-900" />
                    </div>
                  </div>

                  {/* Google Brand & Stars */}
                  <div className="text-center">
                    <div className="text-xs font-bold text-slate-700 flex items-center justify-center gap-1">
                      <span className="text-blue-500 font-black">G</span>
                      <span className="text-red-500 font-black">o</span>
                      <span className="text-yellow-500 font-black">o</span>
                      <span className="text-blue-500 font-black">g</span>
                      <span className="text-green-500 font-black">l</span>
                      <span className="text-red-500 font-black">e</span>
                    </div>
                    <div className="flex justify-center gap-0.5 mt-1 text-amber-400">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────
          3. HOW IT WORKS SECTION (Exact match to reference)
         ───────────────────────────────────────────────────────── */}
      <section id="how-it-works" className="py-16 bg-white border-y border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            How It Works
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-12 font-medium">
            Post a verified Google review in 4 simple steps
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative">
            {/* Step 1 */}
            <div className="bg-slate-50 border border-slate-100 rounded-3xl p-6 text-center relative hover:shadow-md transition-shadow">
              <div className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center mx-auto mb-3">
                1
              </div>
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-xs border border-slate-100 text-slate-800">
                <QrCode className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 mb-1">Scan QR Code</h3>
              <p className="text-xs text-slate-500">Scan the tabletop counter QR code with any smartphone</p>
            </div>

            {/* Step 2 */}
            <div className="bg-slate-50 border border-slate-100 rounded-3xl p-6 text-center relative hover:shadow-md transition-shadow">
              <div className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center mx-auto mb-3">
                2
              </div>
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-xs border border-slate-100 text-amber-500">
                <Star className="w-6 h-6 fill-amber-400" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 mb-1">Select Star Rating</h3>
              <p className="text-xs text-slate-500">Rate your experience from 1 to 5 stars</p>
            </div>

            {/* Step 3 */}
            <div className="bg-slate-50 border border-slate-100 rounded-3xl p-6 text-center relative hover:shadow-md transition-shadow">
              <div className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center mx-auto mb-3">
                3
              </div>
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-xs border border-slate-100 text-emerald-600">
                <Copy className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 mb-1">Copy AI Review</h3>
              <p className="text-xs text-slate-500">Instant natural review generated by AI ready to copy</p>
            </div>

            {/* Step 4 */}
            <div className="bg-slate-50 border border-slate-100 rounded-3xl p-6 text-center relative hover:shadow-md transition-shadow">
              <div className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center mx-auto mb-3">
                4
              </div>
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-xs border border-slate-100 text-blue-600">
                <svg className="w-6 h-6" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                </svg>
              </div>
              <h3 className="font-bold text-sm text-slate-900 mb-1">Post on Google</h3>
              <p className="text-xs text-slate-500">1-click direct redirect to Google Review submission page</p>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────
          4. WHY CHOOSE SECTION (6 Cards, Exact match)
         ───────────────────────────────────────────────────────── */}
      <section id="features" className="py-16 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <div className="flex items-center justify-center gap-3 mb-1">
            <span className="h-px w-10 bg-emerald-300"></span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Why Choose QR Review Booster?
            </h2>
            <span className="h-px w-10 bg-emerald-300"></span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mb-12">
            Engineered specifically to solve local business growth bottlenecks
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-center">
            {/* 1. Super Fast */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-emerald-600">
                <Rocket className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-slate-900 mb-1">Super Fast</h3>
              <p className="text-xs text-slate-500">Review in 10 seconds</p>
            </div>

            {/* 2. Permanent QR */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-emerald-600">
                <InfinityIcon className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-slate-900 mb-1">Permanent QR</h3>
              <p className="text-xs text-slate-500">Print once, works forever without reprinting</p>
            </div>

            {/* 3. AI-Powered */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-emerald-600">
                <Cpu className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-slate-900 mb-1">AI-Powered</h3>
              <p className="text-xs text-slate-500">Smart and authentic review suggestions</p>
            </div>

            {/* 4. Easy Dashboard */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-emerald-600">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-slate-900 mb-1">Easy Dashboard</h3>
              <p className="text-xs text-slate-500">Track reviews, scan trends and subscriptions</p>
            </div>

            {/* 5. Smart Alerts */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-emerald-600">
                <Bell className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-slate-900 mb-1">Smart Alerts</h3>
              <p className="text-xs text-slate-500">Automated reminders before plan expiration</p>
            </div>

            {/* 6. 100% Secure */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-emerald-600">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-slate-900 mb-1">100% Secure</h3>
              <p className="text-xs text-slate-500">Your customer data is always protected</p>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────
          5. CTA & TRUSTED BY SECTION (Exact match)
         ───────────────────────────────────────────────────────── */}
      <section className="py-12 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Big Green Card */}
            <div className="lg:col-span-7 bg-emerald-50/70 border border-emerald-100 rounded-3xl p-8 flex flex-col sm:flex-row items-center gap-6">
              {/* Storefront Graphic with Badge */}
              <div className="flex-shrink-0 text-center">
                <div className="w-28 h-28 bg-white rounded-3xl border border-emerald-100 shadow-md flex items-center justify-center text-emerald-600 mx-auto">
                  <Store className="w-14 h-14" />
                </div>
                <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 bg-white rounded-full shadow-xs border border-slate-100 text-[11px] font-bold text-slate-800">
                  <span className="text-blue-600 font-extrabold">G</span>
                  <span>4.8</span>
                  <div className="flex text-amber-400">
                    <Star className="w-3 h-3 fill-amber-400" />
                  </div>
                  <span className="text-slate-400 font-normal">(12k+ reviews)</span>
                </div>
              </div>

              {/* Text & Button */}
              <div className="text-center sm:text-left space-y-3">
                <h3 className="text-xl font-black text-slate-900 leading-tight">
                  More Google Reviews.
                  <br />
                  More Customers. More Business.
                </h3>
                <p className="text-xs text-slate-600">
                  Start with QR Review Booster today and elevate your local business presence on Google Maps.
                </p>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full font-bold text-xs shadow-md transition-all"
                >
                  <span>Get Started Free</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Right White Card: Trusted by 1000+ */}
            <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-3xl p-8 flex flex-col justify-between text-center">
              <div>
                <h4 className="text-sm font-bold text-slate-800 mb-6">
                  Trusted by 1,000+ Local Businesses
                </h4>

                <div className="grid grid-cols-5 gap-2 text-center text-slate-600">
                  <div>
                    <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-1.5 text-slate-700 border border-slate-100">
                      <Utensils className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-medium block">Restaurants</span>
                  </div>

                  <div>
                    <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-1.5 text-slate-700 border border-slate-100">
                      <Scissors className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-medium block">Salons</span>
                  </div>

                  <div>
                    <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-1.5 text-slate-700 border border-slate-100">
                      <Stethoscope className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-medium block">Clinics</span>
                  </div>

                  <div>
                    <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-1.5 text-slate-700 border border-slate-100">
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-medium block">Shops</span>
                  </div>

                  <div>
                    <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-1.5 text-slate-700 border border-slate-100">
                      <MoreHorizontal className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-medium block">&amp; More...</span>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-100 text-xs text-slate-400">
                Helping local brands grow organic Google ranking
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────
          6. FOOTER (Exact match to reference)
         ───────────────────────────────────────────────────────── */}
      <footer className="bg-slate-900 text-slate-400 py-10 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-800 text-xs">
            {/* Logo */}
            <Link href="/" className="flex items-center">
              <Logo variant="dark" />
            </Link>

            {/* Nav links */}
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 font-medium text-slate-300">
              <a href="#how-it-works" className="hover:text-emerald-400 transition-colors">About</a>
              <span>|</span>
              <a href="#features" className="hover:text-emerald-400 transition-colors">Features</a>
              <span>|</span>
              <a href="#pricing" className="hover:text-emerald-400 transition-colors">Pricing</a>
              <span>|</span>
              <Link href="/privacy" className="hover:text-emerald-400 transition-colors">Privacy</Link>
              <span>|</span>
              <Link href="/terms" className="hover:text-emerald-400 transition-colors">Terms</Link>
              <span>|</span>
              <Link href="/refund-policy" className="hover:text-emerald-400 transition-colors">Refund Policy</Link>
            </div>

            {/* Social Icons */}
            <div className="flex items-center gap-4 text-slate-300">
              <span className="text-xs text-slate-500">Follow Us:</span>
              <a href="#" aria-label="YouTube" className="hover:text-white transition-colors"><Youtube className="w-4 h-4" /></a>
              <a href="#" aria-label="LinkedIn" className="hover:text-white transition-colors"><Linkedin className="w-4 h-4" /></a>
              <a href="#" aria-label="Instagram" className="hover:text-white transition-colors"><Instagram className="w-4 h-4" /></a>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
            <p>© 2026 QR Review Booster. All rights reserved.</p>
            <p className="flex items-center gap-1">
              Made with <span className="text-rose-500">♥</span> for Local Businesses
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
