'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import {
  Star,
  Copy,
  ArrowRight,
  RotateCw,
  Coffee,
  Utensils,
  Scissors,
  Stethoscope,
  ShoppingBag,
  Smartphone,
  Dumbbell,
  Store,
  Info,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Language, Shop } from '@/types';

const CATEGORY_BANNERS: Record<string, string> = {
  restaurant:
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop&q=80',
  cafe:
    'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&auto=format&fit=crop&q=80',
  salon:
    'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800&auto=format&fit=crop&q=80',
  clinic:
    'https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=800&auto=format&fit=crop&q=80',
  gym:
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&auto=format&fit=crop&q=80',
};

const LANGUAGE_OPTIONS: Array<{ id: Language; label: string }> = [
  { id: 'english', label: 'English' },
  { id: 'hinglish', label: 'Hinglish' },
  { id: 'hindi', label: 'हिन्दी' },
  { id: 'marathi', label: 'मराठी' },
  { id: 'gujarati', label: 'ગુજરાતી' },
];

const FALLBACK_REVIEWS: Record<number, string[]> = {
  5: [
    'Excellent service, great quality, and very welcoming staff. Highly recommended!',
    'Outstanding experience! Prompt service, clean space, and genuine hospitality.',
    'Loved everything about my visit. Worth every star — will definitely come back!',
  ],
  4: [
    'Really good experience overall. Polite staff and great quality. Recommended!',
    'Pleasant visit with timely service and fair pricing. Will visit again!',
  ],
  3: [
    'Decent experience overall. Quality was good, though service speed can improve.',
    'Fair visit. Everything was fine, wait time was slightly long during peak hours.',
  ],
  2: [
    'Experience was below expectations. Staff communication and wait times need work.',
  ],
  1: [
    'Disappointed with the visit. Service was delayed and needs management attention.',
  ],
};

function CategoryIcon({ businessType }: { businessType: string }) {
  switch (businessType) {
    case 'cafe':
      return <Coffee className="w-10 h-10 text-amber-800 stroke-[1.8]" />;
    case 'restaurant':
      return <Utensils className="w-10 h-10 text-emerald-700 stroke-[1.8]" />;
    case 'salon':
      return <Scissors className="w-10 h-10 text-purple-700 stroke-[1.8]" />;
    case 'clinic':
      return <Stethoscope className="w-10 h-10 text-sky-700 stroke-[1.8]" />;
    case 'mobile_store':
      return <Smartphone className="w-10 h-10 text-indigo-700 stroke-[1.8]" />;
    case 'gym':
      return <Dumbbell className="w-10 h-10 text-rose-700 stroke-[1.8]" />;
    case 'kirana':
    case 'clothing':
      return <ShoppingBag className="w-10 h-10 text-amber-700 stroke-[1.8]" />;
    default:
      return <Store className="w-10 h-10 text-emerald-700 stroke-[1.8]" />;
  }
}

export default function CustomerReviewPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [shop, setShop] = useState<Shop | null>(null);
  const [loadingShop, setLoadingShop] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [rating, setRating] = useState<number>(5);
  const [language, setLanguage] = useState<Language>('english');
  const [reviewText, setReviewText] = useState<string>('');
  const [generatedDraft, setGeneratedDraft] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);

  const [copied, setCopied] = useState(false);
  const [clipboardBlocked, setClipboardBlocked] = useState(false);
  const [regenCount, setRegenCount] = useState(0);
  const [regenLimitMessage, setRegenLimitMessage] = useState('');

  const [privateMessage, setPrivateMessage] = useState('');
  const [privatePhone, setPrivatePhone] = useState('');
  const [privateSending, setPrivateSending] = useState(false);
  const [privateSent, setPrivateSent] = useState(false);

  const sessionIdRef = useRef<string>('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  if (!sessionIdRef.current && typeof window !== 'undefined') {
    sessionIdRef.current = `sess_${Math.random().toString(36).slice(2, 10)}`;
  }

  const fetchDraft = async (
    targetShop: Shop,
    starRating: number,
    lang: Language,
    excludeText: string
  ) => {
    setIsGenerating(true);
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopId: targetShop.id,
          slug: targetShop.slug,
          sessionId: sessionIdRef.current,
          shopName: targetShop.name,
          businessType: targetShop.businessType,
          city: targetShop.city || 'India',
          rating: starRating,
          language: lang,
          exclude: excludeText,
        }),
      });
      const data = await res.json();
      if (res.status === 429) {
        setRegenLimitMessage(
          data?.error || 'Regeneration limit reached. Feel free to edit the review directly.'
        );
      } else if (data?.success && data?.reviewText) {
        setReviewText(data.reviewText);
        setGeneratedDraft(data.reviewText);
        setIsGenerating(false);
        return;
      }
    } catch {
      // fall through to local pool
    }

    const list = FALLBACK_REVIEWS[starRating] || FALLBACK_REVIEWS[5];
    const pool = list.filter((r) => r.trim().toLowerCase() !== excludeText.trim().toLowerCase());
    const candidates = pool.length > 0 ? pool : list;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    setReviewText(picked);
    setGeneratedDraft(picked);
    setIsGenerating(false);
  };

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoadingShop(true);
    setNotFound(false);

    fetch(`/api/shops/${slug}`)
      .then(async (res) => {
        if (res.status === 404) {
          if (active) {
            setNotFound(true);
            setLoadingShop(false);
          }
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!active || !data) return;
        if (data?.success && data?.shop) {
          const loaded: Shop = data.shop;
          setShop(loaded);
          const initialLang = loaded.defaultLanguage || 'english';
          setLanguage(initialLang);
          setLoadingShop(false);

          const isInactive =
            loaded.status === 'disabled' ||
            loaded.isExpired === true ||
            !loaded.subscription ||
            loaded.subscription.daysRemaining <= 0;

          if (!isInactive) {
            fetch('/api/track', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ shopId: loaded.id, eventType: 'scan' }),
            }).catch(() => {});

            fetchDraft(loaded, 5, initialLang, '');
          }
        } else {
          setNotFound(true);
          setLoadingShop(false);
        }
      })
      .catch(() => {
        if (active) {
          setNotFound(true);
          setLoadingShop(false);
        }
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleSelectStar = async (s: number) => {
    if (!shop) return;
    setRating(s);
    setCopied(false);
    setClipboardBlocked(false);
    setPrivateSent(false);

    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shopId: shop.id, eventType: 'rating_selected', rating: s }),
    }).catch(() => {});

    await fetchDraft(shop, s, language, reviewText);
  };

  const handleSelectLanguage = async (lang: Language) => {
    if (!shop || lang === language) return;
    setLanguage(lang);
    setCopied(false);
    await fetchDraft(shop, rating, lang, reviewText);
  };

  const handleRegenerate = async () => {
    if (!shop) return;
    if (regenCount >= 3) {
      setRegenLimitMessage(
        'Max 3 regenerations per visit reached. You can edit the review text directly below.'
      );
      return;
    }
    setRegenCount((c) => c + 1);
    setCopied(false);
    await fetchDraft(shop, rating, language, reviewText);
  };

  const handleManualCopy = async () => {
    try {
      await navigator.clipboard.writeText(reviewText);
      setCopied(true);
      setClipboardBlocked(false);
    } catch {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.select();
      }
      setClipboardBlocked(true);
    }
  };

  const handleCopyAndPost = async () => {
    if (!shop) return;
    let copySucceeded = false;
    try {
      await navigator.clipboard.writeText(reviewText);
      copySucceeded = true;
      setClipboardBlocked(false);
    } catch {
      setClipboardBlocked(true);
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.select();
      }
    }

    setCopied(true);
    confetti({
      particleCount: 60,
      spread: 60,
      origin: { y: 0.8 },
    });

    fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shopId: shop.id,
        rating,
        generatedText: generatedDraft || reviewText,
        finalText: reviewText,
        language,
      }),
    }).catch(() => {});

    if (copySucceeded) {
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopId: shop.id, eventType: 'copied', rating }),
      }).catch(() => {});
    }

    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shopId: shop.id, eventType: 'google_redirect', rating }),
    }).catch(() => {});

    let url = shop.googleReviewLink;
    if (
      !url ||
      url.includes('sampleShortLink') ||
      url.trim() === 'https://search.google.com'
    ) {
      url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${shop.name} ${shop.city || ''}`
      )}`;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  if (loadingShop) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-[390px] bg-white rounded-[2rem] shadow-xl overflow-hidden border border-slate-200/70 p-6 space-y-5 animate-pulse">
          <div className="h-36 bg-slate-200 rounded-2xl" />
          <div className="w-20 h-20 bg-slate-200 rounded-2xl mx-auto -mt-12 border-4 border-white" />
          <div className="h-5 bg-slate-200 rounded-lg w-3/4 mx-auto" />
          <div className="h-8 bg-slate-100 rounded-xl w-4/5 mx-auto" />
          <div className="h-24 bg-slate-100 rounded-2xl" />
          <div className="h-12 bg-emerald-100 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (notFound || !shop) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-3xl p-8 shadow-sm text-center border border-slate-200">
          <div className="w-14 h-14 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-800">Shop Link Not Found</h2>
          <p className="text-xs text-slate-500 mt-2">
            This QR code does not match an active business profile. Please check with the store staff.
          </p>
        </div>
      </div>
    );
  }

  const isExpired =
    shop.status === 'disabled' ||
    shop.isExpired === true ||
    !shop.subscription ||
    shop.subscription.daysRemaining <= 0;

  if (isExpired) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-3xl p-8 shadow-sm text-center border border-slate-200">
          <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-800">
            {shop.status === 'disabled' ? 'Service Unavailable' : 'Subscription Expired'}
          </h2>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            The QR review link for <strong>{shop.name}</strong> is currently paused. Please contact the store manager to reactivate it.
          </p>
        </div>
      </div>
    );
  }

  const bannerSrc =
    shop.bannerUrl || CATEGORY_BANNERS[shop.businessType] || CATEGORY_BANNERS.restaurant;
  const ratingDisplay = shop.googleRating ? shop.googleRating.toFixed(1) : '4.9';

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center py-6 px-3">
      <div className="w-full max-w-[390px] bg-white rounded-[2rem] shadow-xl overflow-hidden border border-slate-200/70">
        {/* Banner */}
        <div className="relative h-40 w-full overflow-hidden">
          <img src={bannerSrc} alt={shop.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        </div>

        {/* Floating Logo */}
        <div className="relative -mt-10 flex justify-center">
          <div className="w-20 h-20 bg-white rounded-2xl shadow-md border-2 border-slate-50 flex items-center justify-center overflow-hidden">
            {shop.logoUrl ? (
              <img src={shop.logoUrl} alt={shop.name} className="w-full h-full object-cover" />
            ) : (
              <CategoryIcon businessType={shop.businessType} />
            )}
          </div>
        </div>

        {/* Shop Details */}
        <div className="text-center pt-3 pb-2 px-6">
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">{shop.name}</h1>
          <div className="mt-1.5 flex items-center justify-center gap-1.5">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-800">
              <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24">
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
              <span>{ratingDisplay}</span>
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <span className="text-[10px] text-slate-500 font-normal">
                ({shop.googleReviewCount ? `${shop.googleReviewCount.toLocaleString('en-IN')}+` : shop.city || 'Google'})
              </span>
            </div>
          </div>
        </div>

        {/* Experience Question & 5 Stars */}
        <div className="text-center pt-2 pb-3 px-6">
          <h2 className="text-base font-extrabold text-slate-800">How was your experience?</h2>
          <p className="text-xs text-slate-400 font-medium mt-0.5">Tap stars to customize your review</p>

          <div className="flex items-center justify-center gap-2 mt-3">
            {[1, 2, 3, 4, 5].map((s) => {
              const isSelected = rating >= s;
              const isFifth = s === 5 && rating === 5;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSelectStar(s)}
                  className={`p-1.5 rounded-full transition-transform active:scale-90 ${
                    isFifth ? 'bg-amber-100/70 p-2' : ''
                  }`}
                  aria-label={`${s} Stars`}
                >
                  <Star
                    className={`w-7 h-7 ${
                      isSelected
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-200 fill-slate-100'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Language Pills */}
          <div className="mt-3 flex items-center justify-center flex-wrap gap-1.5">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectLanguage(opt.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                  language === opt.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Review Draft Box */}
        <div className="px-5 pb-5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-2 px-1">
            <div className="flex items-center gap-1.5 text-emerald-700">
              <Sparkles className="w-4 h-4 text-emerald-600 fill-emerald-600" />
              <span>Your review draft is ready!</span>
            </div>
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={isGenerating || regenCount >= 3}
              className="flex items-center gap-1 text-emerald-700 hover:text-emerald-800 disabled:opacity-40 text-xs font-semibold"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>Regenerate ({Math.max(0, 3 - regenCount)})</span>
            </button>
          </div>

          <div className="bg-white border-2 border-emerald-100/90 rounded-2xl p-3.5 shadow-xs relative">
            {isGenerating ? (
              <div className="py-4 text-center text-xs text-slate-400 animate-pulse">
                Generating fresh review...
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                value={reviewText}
                onChange={(e) => {
                  setReviewText(e.target.value);
                  setCopied(false);
                }}
                maxLength={300}
                rows={3}
                className="w-full text-xs font-medium text-slate-800 leading-relaxed outline-none resize-none bg-transparent"
              />
            )}
            <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1 font-medium">
              <span>Feel free to edit before posting</span>
              <span>{reviewText.length}/300</span>
            </div>
          </div>

          {regenLimitMessage && (
            <p className="mt-2 text-[11px] text-amber-700 font-medium px-1">
              {regenLimitMessage}
            </p>
          )}

          {/* Primary Action Button */}
          <div className="mt-4">
            <button
              type="button"
              disabled={isGenerating || !reviewText.trim()}
              onClick={handleCopyAndPost}
              className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-2xl text-sm font-bold shadow-md shadow-emerald-700/20 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <Copy className="w-4 h-4" />
              <span>Copy &amp; Post on Google</span>
              <ArrowRight className="w-4 h-4 ml-0.5" />
            </button>
          </div>

          {/* Feedback Toast / Manual Copy Fallback */}
          {copied && !clipboardBlocked && (
            <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-emerald-900 text-[11px] font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Review copied! Paste it in the Google Maps tab and tap Post.</span>
            </div>
          )}

          {clipboardBlocked && (
            <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-2xl space-y-2 text-amber-900 text-[11px] font-semibold">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>Browser blocked auto-copy. Tap below or long-press the text above to copy:</span>
              </div>
              <button
                type="button"
                onClick={handleManualCopy}
                className="px-3 py-1 bg-amber-600 text-white rounded-lg text-[11px] font-bold"
              >
                Copy Review Text
              </button>
            </div>
          )}

          {rating <= 3 && (
            <div className="mt-3 p-3.5 bg-amber-50/80 border border-amber-200 rounded-2xl space-y-2">
              <p className="text-[11px] font-bold text-amber-900">
                Had an issue? Share private feedback directly with {shop.name} management:
              </p>
              {privateSent ? (
                <p className="text-xs font-semibold text-emerald-700">
                  Thank you — your feedback was sent directly to the store manager.
                </p>
              ) : (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={privateMessage}
                    onChange={(e) => setPrivateMessage(e.target.value)}
                    placeholder="Tell the manager what went wrong..."
                    className="w-full px-3 py-1.5 bg-white border border-amber-200 rounded-xl text-xs outline-none focus:border-amber-500"
                  />
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      value={privatePhone}
                      onChange={(e) => setPrivatePhone(e.target.value)}
                      placeholder="Phone (optional, for callback)"
                      className="flex-1 px-3 py-1.5 bg-white border border-amber-200 rounded-xl text-xs outline-none focus:border-amber-500"
                    />
                    <button
                      type="button"
                      disabled={privateSending || privateMessage.trim().length < 3}
                      onClick={async () => {
                        if (privateMessage.trim().length < 3) return;
                        setPrivateSending(true);
                        await fetch('/api/feedback', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            shopId: shop.id,
                            rating,
                            message: privateMessage.trim(),
                            customerPhone: privatePhone.trim() || undefined,
                          }),
                        }).catch(() => {});
                        setPrivateSending(false);
                        setPrivateSent(true);
                      }}
                      className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold"
                    >
                      {privateSending ? 'Sending...' : 'Send'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Google Brand Stamp */}
          <div className="mt-5 pt-3 text-center flex items-center justify-center gap-1.5 text-xs text-slate-600 font-medium">
            <div className="w-4 h-4">
              <svg viewBox="0 0 24 24">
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
            </div>
            <span>
              Review us on <strong className="text-slate-800">Google</strong>
            </span>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-center gap-1.5">
            <span className="text-[10px] text-slate-400 font-medium">Powered by</span>
            <img src="/logo.png" alt="QR Review Booster" className="h-5 w-auto object-contain" />
          </div>
        </div>
      </div>
    </div>
  );
}
