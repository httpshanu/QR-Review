'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PaytmStandeeModal from '@/components/PaytmStandeeModal';
import PaymentModal from '@/components/PaymentModal';
import {
  Coffee,
  LayoutDashboard,
  Star,
  QrCode,
  CreditCard,
  Settings,
  LogOut,
  Headphones,
  CheckCircle2,
  Download,
  Copy,
  Printer,
  Sparkles,
  ArrowRight,
  TrendingUp,
  RotateCw,
  Eye,
  Smartphone,
  ExternalLink,
  AlertTriangle,
  MessageSquareWarning,
  Menu,
  X,
  Receipt,
} from 'lucide-react';
import { generateQrDataUrl, generateQrSvgString } from '@/lib/qr-client';
import { isDirectGoogleReviewLink } from '@/lib/subscription';
import {
  Language,
  PaymentOrderItem,
  PrivateFeedbackItem,
  Review,
  Shop,
} from '@/types';

export default function ShopOwnerDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [shopsList, setShopsList] = useState<Shop[]>([]);
  const [shop, setShop] = useState<Shop | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [privateFeedbacks, setPrivateFeedbacks] = useState<PrivateFeedbackItem[]>([]);
  const [orders, setOrders] = useState<PaymentOrderItem[]>([]);
  const [funnel, setFunnel] = useState<{
    scan: number;
    copied: number;
    google_redirect: number;
    private_feedback: number;
  }>({
    scan: 0,
    copied: 0,
    google_redirect: 0,
    private_feedback: 0,
  });

  const [qrUrl, setQrUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [selectedReviewForReply, setSelectedReviewForReply] = useState<Review | null>(null);
  const [editableReply, setEditableReply] = useState('');
  const [copiedReply, setCopiedReply] = useState(false);
  const [isRegeneratingReply, setIsRegeneratingReply] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showPaytmStandeeModal, setShowPaytmStandeeModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [settingsForm, setSettingsForm] = useState({
    name: '',
    city: '',
    ownerName: '',
    ownerPhone: '',
    ownerEmail: '',
    googleReviewLink: '',
    defaultLanguage: 'english' as Language,
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(false);
  const [settingsError, setSettingsError] = useState('');

  const liveReviewLink = shop
    ? typeof window !== 'undefined'
      ? `${window.location.origin}/r/${shop.slug}`
      : `http://localhost:3000/r/${shop.slug}`
    : '';

  const loadShopDetails = useCallback(async (slug: string) => {
    try {
      const res = await fetch(`/api/shops/${slug}`);
      const data = await res.json();
      if (data?.success && data?.shop) {
        const s: Shop = data.shop;
        setShop(s);
        setReviews(Array.isArray(data.shop.reviews) ? data.shop.reviews : []);
        setPrivateFeedbacks(
          Array.isArray(data.shop.privateFeedbacks) ? data.shop.privateFeedbacks : []
        );
        setOrders(Array.isArray(data.shop.orders) ? data.shop.orders : []);
        if (data.shop.funnel) {
          setFunnel({
            scan: data.shop.funnel.scan || 0,
            copied: data.shop.funnel.copied || 0,
            google_redirect: data.shop.funnel.google_redirect || 0,
            private_feedback: data.shop.funnel.private_feedback || 0,
          });
        }
        setSettingsForm({
          name: s.name || '',
          city: s.city || '',
          ownerName: s.ownerName || '',
          ownerPhone: s.ownerPhone || '',
          ownerEmail: s.ownerEmail || '',
          googleReviewLink: s.googleReviewLink || '',
          defaultLanguage: (s.defaultLanguage || 'english') as Language,
        });
      }
    } catch (err) {
      console.error('Failed to sync shop details:', err);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/shops')
      .then((res) => {
        if (res.status === 401) {
          router.push('/owner/login');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!active || !data) return;
        if (data?.success && Array.isArray(data.shops)) {
          setShopsList(data.shops);
          if (data.shops.length > 0) {
            setShop(data.shops[0]);
            loadShopDetails(data.shops[0].slug);
          }
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router, loadShopDetails]);

  useEffect(() => {
    if (!liveReviewLink) return;
    generateQrDataUrl(liveReviewLink).then((url) => setQrUrl(url));
  }, [liveReviewLink]);

  const handleOpenSettings = () => {
    if (!shop) return;
    setSettingsForm({
      name: shop.name || '',
      city: shop.city || '',
      ownerName: shop.ownerName || '',
      ownerPhone: shop.ownerPhone || '',
      ownerEmail: shop.ownerEmail || '',
      googleReviewLink: shop.googleReviewLink || '',
      defaultLanguage: (shop.defaultLanguage || 'english') as Language,
    });
    setSaveSuccessMsg(false);
    setSettingsError('');
    setShowSettingsModal(true);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop) return;
    setIsSavingSettings(true);
    setSettingsError('');
    try {
      const res = await fetch(`/api/shops/${shop.slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settingsForm),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setSettingsError(data?.error || 'Could not save settings');
        setIsSavingSettings(false);
        return;
      }
      await loadShopDetails(shop.slug);
      setSaveSuccessMsg(true);
      setTimeout(() => {
        setShowSettingsModal(false);
        setSaveSuccessMsg(false);
      }, 1200);
    } catch {
      setSettingsError('Network error while saving settings');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleCopyLink = () => {
    if (!liveReviewLink) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(liveReviewLink).catch(() => {});
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  const handleCopyReplyText = (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedReply(true);
    setTimeout(() => setCopiedReply(false), 3000);
  };

  const handleDirectPrint = () => {
    setShowPrintModal(true);
    setTimeout(() => {
      window.print();
    }, 400);
  };

  const handleOpenReplyModal = (review: Review) => {
    const initial =
      review.aiReply ||
      (review.rating >= 4
        ? `Thank you so much for your ${review.rating}-star rating! We are thrilled to serve you at ${shop?.name || 'our store'} and look forward to welcoming you again.`
        : `Thank you for your feedback. We take all customer suggestions seriously and would love to serve you better on your next visit.`);
    setSelectedReviewForReply(review);
    setEditableReply(initial);
    setCopiedReply(false);
  };

  const handleRegenerateReply = async () => {
    if (!selectedReviewForReply || !shop) return;
    setIsRegeneratingReply(true);
    try {
      const res = await fetch('/api/ai/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewId: selectedReviewForReply.id,
          shopName: shop.name,
          reviewText: selectedReviewForReply.finalText || selectedReviewForReply.generatedText,
          rating: selectedReviewForReply.rating,
          exclude: editableReply,
        }),
      });
      const data = await res.json();
      if (data?.success && data?.replyText) {
        const updated = { ...selectedReviewForReply, aiReply: data.replyText };
        setSelectedReviewForReply(updated);
        setEditableReply(data.replyText);
        setReviews((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      }
    } catch {
      // ignore error
    } finally {
      setIsRegeneratingReply(false);
    }
  };

  const handleToggleFeedbackResolved = async (fb: PrivateFeedbackItem) => {
    if (!shop) return;
    const next = !fb.resolved;
    setPrivateFeedbacks((prev) =>
      prev.map((item) => (item.id === fb.id ? { ...item, resolved: next } : item))
    );
    await fetch('/api/feedback', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: fb.id, shopId: shop.id, resolved: next }),
    }).catch(() => {});
  };

  const handleDownloadPng = () => {
    if (!qrUrl || !shop) return;
    const a = document.createElement('a');
    a.href = qrUrl;
    a.download = `${shop.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-scanner.png`;
    a.click();
  };

  const handleDownloadSvg = async () => {
    if (!liveReviewLink || !shop) return;
    const svgString = await generateQrSvgString(liveReviewLink);
    const blob = new Blob([svgString], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${shop.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-scanner.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-xs text-center space-y-2 max-w-sm w-full">
          <div className="w-10 h-10 rounded-full border-4 border-emerald-600 border-t-transparent animate-spin mx-auto" />
          <p className="text-sm font-bold text-slate-800">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-xs text-center space-y-4 max-w-md w-full">
          <QrCode className="w-12 h-12 text-emerald-600 mx-auto" />
          <h2 className="text-xl font-black text-slate-900">No Business Linked Yet</h2>
          <p className="text-xs text-slate-500">
            We couldn&apos;t find a shop linked to your mobile number. Start a 14-day free trial or contact support.
          </p>
          <div className="flex gap-2 justify-center">
            <Link
              href="/signup"
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
            >
              Launch New Shop
            </Link>
            <button
              type="button"
              onClick={async () => {
                await fetch('/api/auth/logout', { method: 'POST' });
                router.push('/owner/login');
              }}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  const daysRemaining = shop.subscription?.daysRemaining ?? 0;
  const isDisabled = shop.status === 'disabled';
  const isExpired = !isDisabled && (shop.isExpired || daysRemaining <= 0);
  const isExpiringSoon = !isDisabled && !isExpired && daysRemaining <= 7;

  const totalPlanDays =
    shop.subscription?.isTrial
      ? 14
      : (shop.subscription?.planMonths || 6) * 30;
  const progressPct = isExpired || isDisabled
    ? 0
    : Math.min(100, Math.max(4, Math.round((daysRemaining / Math.max(1, totalPlanDays)) * 100)));

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '—';

  const unresolvedCount = privateFeedbacks.filter((f) => !f.resolved).length;
  const hasDirectGoogleLink = isDirectGoogleReviewLink(shop.googleReviewLink);
  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 5);
  const supportPhone = process.env.NEXT_PUBLIC_SUPPORT_PHONE || '919876543210';

  const SidebarBody = () => (
    <>
      <div>
        <div className="text-center px-3 py-6 mb-2 border-b border-slate-800/80">
          <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center text-slate-900 mx-auto mb-2.5 shadow-md overflow-hidden">
            {shop.logoUrl ? (
              <img src={shop.logoUrl} alt={shop.name} className="w-full h-full object-cover" />
            ) : (
              <Coffee className="w-7 h-7 text-amber-900" />
            )}
          </div>
          <h2 className="font-extrabold text-white text-sm tracking-tight">{shop.name}</h2>
          <p className="text-[11px] text-slate-400 font-medium">Shop Owner Dashboard</p>
          {shopsList.length > 1 && (
            <select
              value={shop.slug}
              onChange={(e) => {
                const chosen = shopsList.find((s) => s.slug === e.target.value);
                if (chosen) {
                  setShop(chosen);
                  loadShopDetails(chosen.slug);
                  setMobileNavOpen(false);
                }
              }}
              className="mt-2.5 w-full bg-slate-800 border border-slate-700 text-white text-xs rounded-lg px-2 py-1.5 outline-none"
            >
              {shopsList.map((s) => (
                <option key={s.id} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <nav className="space-y-1 text-sm font-semibold pt-2">
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl bg-emerald-600 text-white shadow-sm"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 transition-all"
          >
            <Star className="w-4 h-4" />
            <span>Reviews &amp; Replies</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              document.getElementById('feedback-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 transition-all"
          >
            <span className="flex items-center gap-3">
              <MessageSquareWarning className="w-4 h-4 text-amber-400" />
              <span>Private Feedback</span>
            </span>
            {unresolvedCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-bold bg-amber-500 text-slate-900 rounded-full">
                {unresolvedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              setShowPrintModal(true);
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 transition-all"
          >
            <QrCode className="w-4 h-4" />
            <span>QR &amp; Standee</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              setShowPaymentModal(true);
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 transition-all text-left"
          >
            <CreditCard className="w-4 h-4 text-emerald-400" />
            <span>
              {shop.subscription?.isTrial
                ? 'Upgrade Plan'
                : `Subscription (${shop.subscription?.planMonths || 6}M)`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              handleOpenSettings();
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 transition-all text-left"
          >
            <Settings className="w-4 h-4 text-blue-400" />
            <span>Settings</span>
          </button>
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-800/80">
        <button
          type="button"
          onClick={async () => {
            await fetch('/api/auth/logout', { method: 'POST' });
            router.push('/owner/login');
            router.refresh();
          }}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-slate-400 hover:text-rose-400 transition-colors rounded-xl"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-100 flex font-sans text-slate-800">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-[#1a2232] text-slate-300 flex-col justify-between p-4 flex-shrink-0">
        <SidebarBody />
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="w-64 bg-[#1a2232] text-slate-300 flex flex-col justify-between p-4 h-full">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <SidebarBody />
          </div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-8 py-4 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden p-2 rounded-xl bg-slate-100 text-slate-700"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                Welcome back{shop.ownerName ? `, ${shop.ownerName.split(' ')[0]}` : ''}!
              </h1>
              <p className="text-xs text-slate-500 font-medium hidden sm:block">
                Manage your QR standee, reviews, customer feedback, and subscription.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href={`/r/${shop.slug}`}
              target="_blank"
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Test Customer View</span>
              <span className="sm:hidden">Preview</span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </Link>

            <button
              type="button"
              onClick={() => {
                const text = encodeURIComponent(
                  `Hi Support, I need help with my QR Review Booster account for ${shop.name} (${shop.slug}).`
                );
                window.open(`https://api.whatsapp.com/send?phone=${supportPhone}&text=${text}`, '_blank');
              }}
              className="px-3 sm:px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 flex items-center gap-2 shadow-xs transition-colors"
            >
              <Headphones className="w-4 h-4 text-slate-500" />
              <span className="hidden sm:inline">Need Help?</span>
            </button>
          </div>
        </header>

        <div className="p-4 sm:p-8 space-y-6">
          {/* Actionable Alerts */}
          {(isExpired || isDisabled) && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-extrabold text-rose-900">
                    {isDisabled ? 'Your QR Review Link is Paused by Admin' : 'Subscription Expired — Counter QR Paused'}
                  </h4>
                  <p className="text-xs text-rose-700 mt-0.5">
                    {isDisabled
                      ? 'Please contact support to reactivate your business account.'
                      : 'Renew your plan now to reactivate the exact same printed QR code immediately.'}
                  </p>
                </div>
              </div>
              {!isDisabled && (
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(true)}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold whitespace-nowrap"
                >
                  Renew Now
                </button>
              )}
            </div>
          )}

          {isExpiringSoon && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-extrabold text-amber-900">
                    Subscription Expiring in {daysRemaining} Day{daysRemaining === 1 ? '' : 's'}
                  </h4>
                  <p className="text-xs text-amber-700 mt-0.5">
                    Renew early so your counter QR standee continues collecting reviews uninterrupted.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPaymentModal(true)}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold whitespace-nowrap"
              >
                Extend Plan
              </button>
            </div>
          )}

          {!hasDirectGoogleLink && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-extrabold text-blue-900">
                    Direct Google Review Link Recommended
                  </h4>
                  <p className="text-xs text-blue-700 mt-0.5">
                    Your shop currently uses a Google Maps search fallback. Add your direct Google review link in Settings for 1-tap review posting.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleOpenSettings}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold whitespace-nowrap"
              >
                Update Link
              </button>
            </div>
          )}

          {/* Top Grid: Subscription + Standee */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Subscription Status Card */}
            <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900 mb-4 flex items-center justify-between">
                  <span>Subscription Status</span>
                  <span
                    className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full border ${
                      isDisabled || isExpired
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : isExpiringSoon
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {shop.subscription?.isTrial ? 'Free Trial' : 'Auto-Protected'}
                  </span>
                </h3>

                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center shadow-xs ${
                        isDisabled || isExpired
                          ? 'bg-rose-100 text-rose-600'
                          : isExpiringSoon
                          ? 'bg-amber-100 text-amber-600'
                          : 'bg-emerald-100 text-emerald-600'
                      }`}
                    >
                      {isDisabled || isExpired ? (
                        <AlertTriangle className="w-6 h-6" />
                      ) : (
                        <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
                      )}
                    </div>
                    <div>
                      <span className="text-xl font-black text-slate-900">
                        {isDisabled
                          ? 'Paused'
                          : isExpired
                          ? 'Expired'
                          : isExpiringSoon
                          ? 'Expiring Soon'
                          : 'Active'}
                      </span>
                      <p className="text-xs text-slate-500 font-semibold">
                        {shop.subscription?.isTrial
                          ? '14-Day Free Trial'
                          : `Plan: ${shop.subscription?.planMonths || 6} Months Duration`}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        isDisabled || isExpired
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : isExpiringSoon
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {daysRemaining} days left
                    </span>
                    <p className="text-[11px] text-slate-400 mt-1 font-medium">
                      {shop.subscription?.endAt
                        ? `Expires: ${new Date(shop.subscription.endAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}`
                        : 'No active expiry'}
                    </p>
                  </div>
                </div>

                <div className="mt-5 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-600 space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span>Available Plan Tiers:</span>
                    <span className="text-emerald-700 font-bold">3, 6, 8 &amp; 12 Months</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Your permanent slug <code className="font-mono text-slate-600">/r/{shop.slug}</code> never changes even after renewal.
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="text-[11px] text-slate-500 font-medium">Instant UPI / Card Payment</div>
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(true)}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{isExpired || shop.subscription?.isTrial ? 'Activate Paid Plan' : 'Renew Subscription'}</span>
                </button>
              </div>

              <div className="mt-4">
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isExpired || isDisabled
                        ? 'bg-rose-500'
                        : isExpiringSoon
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Scanner & Standee Card */}
            <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-emerald-600" />
                    <span>Official Review Scanner</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Permanent counter standee with live Google rating &amp; branding
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDirectPrint}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Standee</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="w-full sm:w-56 bg-gradient-to-b from-slate-50 via-white to-slate-50 p-4 rounded-2xl border-2 border-slate-200/90 shadow-md text-center flex-shrink-0">
                  <div className="text-xs font-black text-slate-900 tracking-tight leading-tight">
                    {shop.name}
                  </div>

                  <div className="mt-1.5 mb-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-800">
                    <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                    </svg>
                    <span>{(shop.googleRating || 4.9).toFixed(1)}</span>
                    <div className="flex text-amber-400">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                  </div>

                  <div className="bg-white p-2.5 rounded-xl border border-slate-200/90 shadow-inner inline-block mx-auto mb-2">
                    {qrUrl ? (
                      <img src={qrUrl} alt="Scanner QR" className="w-28 h-28 mx-auto object-contain" />
                    ) : (
                      <div className="w-28 h-28 bg-slate-100 rounded-lg animate-pulse" />
                    )}
                  </div>

                  <div className="text-[10px] font-bold text-slate-700">SCAN TO REVIEW</div>
                  <div className="text-[9px] text-slate-400">Takes only 10 seconds</div>
                </div>

                <div className="flex-1 w-full space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Direct Review Link:
                    </label>
                    <div className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-medium text-slate-700">
                      <span className="truncate">{liveReviewLink}</span>
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="p-1 hover:text-emerald-600 transition-colors flex-shrink-0"
                        title="Copy short link"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                    <button
                      type="button"
                      onClick={handleDownloadPng}
                      className="py-2.5 px-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-500" />
                      <span>Download PNG</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadSvg}
                      className="py-2.5 px-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-500" />
                      <span>Download SVG</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowPaytmStandeeModal(true)}
                    className="w-full py-2.5 bg-gradient-to-r from-[#002970] to-[#00b9f5] hover:opacity-95 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition-all"
                  >
                    <Sparkles className="w-4 h-4 text-cyan-300" />
                    <span>View &amp; Print Paytm-Style Standee</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDirectPrint}
                    className="w-full py-2.5 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-colors"
                  >
                    <Printer className="w-4 h-4 text-emerald-400" />
                    <span>Print Table Standee (A4 / Counter Card)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedLink ? 'Link Copied to Clipboard!' : 'Copy Review Link'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Performance + Recent Reviews */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <h3 className="font-bold text-sm text-slate-900 mb-4">Performance Overview</h3>

              <div className="grid grid-cols-3 gap-2 text-center py-4 border-y border-slate-100">
                <div>
                  <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center mx-auto mb-1 text-slate-600">
                    <Eye className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 block">Total Scans</span>
                  <div className="text-xl font-black text-slate-900 mt-0.5">
                    {funnel.scan.toLocaleString('en-IN')}
                  </div>
                </div>

                <div>
                  <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-1 text-emerald-600">
                    <Star className="w-4 h-4 fill-emerald-500" />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 block">Drafts Copied</span>
                  <div className="text-xl font-black text-slate-900 mt-0.5">
                    {reviews.length.toLocaleString('en-IN')}
                  </div>
                </div>

                <div>
                  <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center mx-auto mb-1 text-amber-500">
                    <Star className="w-4 h-4 fill-amber-400" />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 block">Avg Rating</span>
                  <div className="text-xl font-black text-slate-900 mt-0.5 flex items-center justify-center gap-0.5">
                    <span>{avgRating}</span>
                    {avgRating !== '—' && <Star className="w-4 h-4 fill-amber-400 text-amber-400" />}
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-emerald-700 font-bold pt-3 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Google Redirects: {funnel.google_redirect}</span>
                </span>
                <span className="text-slate-400 font-medium">
                  {funnel.scan > 0
                    ? `${Math.round((funnel.google_redirect / funnel.scan) * 100)}% conv.`
                    : 'Live tracking'}
                </span>
              </div>
            </div>

            {/* Reviews List */}
            <div
              id="reviews-section"
              className="lg:col-span-8 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4 gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">
                      Customer Reviews &amp; AI Replies
                    </h3>
                    <p className="text-xs text-slate-400">
                      Review generated drafts &amp; generate Google Business Profile replies
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 whitespace-nowrap">
                    {funnel.scan} Scans • {reviews.length} Reviews
                  </span>
                </div>

                {visibleReviews.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-100">
                    No customer reviews recorded yet. Share or scan your counter QR code to test!
                  </div>
                ) : (
                  <div className="space-y-3">
                    {visibleReviews.map((r) => (
                      <div
                        key={r.id}
                        className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between gap-4 hover:bg-slate-100/60 transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center flex-shrink-0">
                            {r.rating}★
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <div className="flex text-amber-400">
                                {[...Array(5)].map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`w-3 h-3 ${
                                      i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-[10px] text-slate-400 font-semibold">
                                {new Date(r.createdAt).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-500 capitalize">
                                {r.language}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-slate-800 mt-1 line-clamp-2">
                              &ldquo;{r.finalText || r.generatedText}&rdquo;
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenReplyModal(r)}
                          className="px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors flex items-center gap-1.5 whitespace-nowrap flex-shrink-0"
                        >
                          <Sparkles className="w-3 h-3 text-emerald-600" />
                          <span>AI Reply</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="text-[11px] text-slate-400 pt-3 flex items-center justify-between border-t border-slate-100 mt-3">
                <span>1-click AI replies generate professional Google Business Profile responses.</span>
                {reviews.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowAllReviews((v) => !v)}
                    className="text-emerald-700 font-bold hover:underline"
                  >
                    {showAllReviews ? 'Show Less' : `View All (${reviews.length})`}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Private Customer Feedback & Billing History Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div
              id="feedback-section"
              className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <MessageSquareWarning className="w-4 h-4 text-amber-600" />
                    <span>Private Customer Feedback Inbox</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Direct concerns submitted by customers who rated 1–3 stars
                  </p>
                </div>
                {unresolvedCount > 0 && (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                    {unresolvedCount} Open
                  </span>
                )}
              </div>

              {privateFeedbacks.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-100">
                  No private complaints or feedback yet.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {privateFeedbacks.map((fb) => (
                    <div
                      key={fb.id}
                      className={`p-3.5 rounded-2xl border flex items-start justify-between gap-3 ${
                        fb.resolved
                          ? 'bg-slate-50 border-slate-100 opacity-75'
                          : 'bg-amber-50/50 border-amber-200/80'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                            {fb.rating} ★
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {new Date(fb.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          {fb.customerPhone && (
                            <span className="text-[11px] font-mono text-slate-600">
                              📞 {fb.customerPhone}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-medium text-slate-800">{fb.message}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleFeedbackResolved(fb)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap flex-shrink-0 ${
                          fb.resolved
                            ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {fb.resolved ? 'Resolved ✓' : 'Mark Resolved'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-blue-600" />
                    <span>Invoices &amp; Billing</span>
                  </h3>
                  <p className="text-xs text-slate-400">Your Razorpay subscription receipts</p>
                </div>
              </div>

              {orders.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-100">
                  No online payment invoices yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-800">
                          {ord.invoiceNumber || `Order #${ord.id.slice(-6).toUpperCase()}`}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {ord.planMonths} Months •{' '}
                          {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-black text-slate-900">
                          ₹{ord.amount.toLocaleString('en-IN')}
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase ${
                            ord.status === 'paid' ? 'text-emerald-600' : 'text-amber-600'
                          }`}
                        >
                          {ord.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* AI Reply Modal */}
      {selectedReviewForReply && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>AI Generated Owner Reply</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReviewForReply(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm p-1"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs text-slate-700">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-slate-900">Customer Review:</span>
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3 h-3 ${
                        i < selectedReviewForReply.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-200'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="italic text-slate-800">
                &ldquo;{selectedReviewForReply.finalText || selectedReviewForReply.generatedText}&rdquo;
              </p>
            </div>

            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider">
                  Editable Reply Draft:
                </span>
                <button
                  type="button"
                  onClick={handleRegenerateReply}
                  disabled={isRegeneratingReply}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100/70 transition-colors"
                >
                  <RotateCw className={`w-3 h-3 ${isRegeneratingReply ? 'animate-spin' : ''}`} />
                  <span>Regenerate Reply</span>
                </button>
              </div>

              {isRegeneratingReply ? (
                <div className="py-3 text-xs text-slate-400 animate-pulse">
                  Generating fresh reply...
                </div>
              ) : (
                <textarea
                  value={editableReply}
                  onChange={(e) => {
                    setEditableReply(e.target.value);
                    setCopiedReply(false);
                  }}
                  rows={3}
                  className="w-full bg-white/80 border border-emerald-200 rounded-xl p-2.5 text-xs text-emerald-950 font-medium leading-relaxed outline-none focus:border-emerald-500"
                />
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleCopyReplyText(editableReply)}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-2"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedReply ? 'Reply Copied to Clipboard!' : 'Copy Reply for Google'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedReviewForReply(null)}
                className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Standee Modal */}
      {showPrintModal && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Tabletop Standee Print Preview</h3>
                <p className="text-xs text-slate-400">Ready to print on any standard A4 or counter card</p>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm p-1"
              >
                ✕
              </button>
            </div>

            <div
              id="printable-standee"
              className="bg-white rounded-2xl border-2 border-slate-300 p-6 text-center shadow-lg mx-auto"
            >
              <div className="inline-block bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full text-[11px] font-black tracking-wider uppercase mb-3 border border-emerald-200">
                Official Google Review Partner
              </div>

              <h2 className="text-2xl font-black text-slate-900 tracking-tight leading-tight mb-1">
                {shop.name}
              </h2>

              <div className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 mb-4">
                <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                </svg>
                <span>{(shop.googleRating || 4.9).toFixed(1)}</span>
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <span className="text-[11px] text-slate-500 font-semibold">(Google Reviews)</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border-2 border-slate-900 inline-block mx-auto mb-3 shadow-md">
                {qrUrl ? (
                  <img src={qrUrl} alt="Scan QR" className="w-44 h-44 mx-auto object-contain" />
                ) : (
                  <div className="w-44 h-44 bg-slate-100 rounded-lg animate-pulse" />
                )}
                <div className="mt-1 text-[11px] font-mono font-bold text-slate-700">
                  SCAN WITH ANY CAMERA
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[10px] text-slate-600 font-semibold mb-3 max-w-xs mx-auto">
                <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100">1. Scan QR</div>
                <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100">2. Pick Stars</div>
                <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100">3. Post Review</div>
              </div>

              <div className="text-[10px] text-slate-400 font-medium">
                Powered by QR Review Booster • Scan • Rate • Review • Grow
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Standee Now</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <PaytmStandeeModal
        isOpen={showPaytmStandeeModal}
        onClose={() => setShowPaytmStandeeModal(false)}
        shopName={shop.name}
        category={shop.businessType}
        city={shop.city}
        slug={shop.slug}
        qrUrl={qrUrl}
        rating={shop.googleRating || 4.9}
        totalReviews={
          shop.googleReviewCount ? `${shop.googleReviewCount.toLocaleString('en-IN')}+` : 'Reviews'
        }
      />

      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        shopId={shop.id}
        shopName={shop.name}
        currentPlanMonths={shop.subscription?.planMonths || 6}
        onPaymentSuccess={() => {
          loadShopDetails(shop.slug);
        }}
      />

      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 px-6 py-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-400">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base">Shop Settings</h3>
                  <p className="text-xs text-slate-400">Update your business details and review links</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="p-6 space-y-4">
              {saveSuccessMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Settings updated successfully!</span>
                </div>
              )}
              {settingsError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold">
                  {settingsError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Business Name</label>
                  <input
                    type="text"
                    required
                    value={settingsForm.name}
                    onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={settingsForm.city}
                    onChange={(e) => setSettingsForm({ ...settingsForm, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Owner Name</label>
                  <input
                    type="text"
                    value={settingsForm.ownerName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, ownerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Owner WhatsApp Phone</label>
                  <input
                    type="text"
                    required
                    value={settingsForm.ownerPhone}
                    onChange={(e) => setSettingsForm({ ...settingsForm, ownerPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Owner Email (for Expiry Alerts)</label>
                <input
                  type="email"
                  value={settingsForm.ownerEmail}
                  onChange={(e) => setSettingsForm({ ...settingsForm, ownerEmail: e.target.value })}
                  placeholder="owner@business.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Google Review Link</label>
                <input
                  type="url"
                  required
                  value={settingsForm.googleReviewLink}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, googleReviewLink: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  placeholder="https://search.google.com/local/writereview?placeid=..."
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Must be a valid Google Maps / g.page review URL.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Default AI Review Language
                </label>
                <select
                  value={settingsForm.defaultLanguage}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      defaultLanguage: e.target.value as Language,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  <option value="english">English (Default)</option>
                  <option value="hindi">Hindi (हिन्दी)</option>
                  <option value="hinglish">Hinglish</option>
                  <option value="marathi">Marathi (मराठी)</option>
                  <option value="gujarati">Gujarati (ગુજરાતી)</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingSettings}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-50"
                >
                  {isSavingSettings ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
