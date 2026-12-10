'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Logo from '@/components/Logo';
import PaytmStandeeModal from '@/components/PaytmStandeeModal';
import ReminderModal from '@/components/ReminderModal';
import {
  Star,
  LayoutDashboard,
  Store,
  CreditCard,
  Bell,
  ClipboardList,
  Settings,
  LogOut,
  QrCode,
  IndianRupee,
  Plus,
  Send,
  Download,
  Search,
  RefreshCw,
  Power,
  ArrowUpRight,
  ChevronDown,
  CheckCircle2,
  AlertTriangle,
  Coffee,
  Printer,
  MapPin,
  Pencil,
  Menu,
  X,
  Clock,
} from 'lucide-react';
import businessConfig from '@/config/business-types.json';
import { generateQrDataUrl } from '@/lib/qr-client';
import { ActivityLogItem, Language, Shop } from '@/types';

interface AdminOverviewData {
  kpis: {
    totalShops: number;
    activeShops: number;
    expiringSoonShops: number;
    expiredShops: number;
    disabledShops: number;
    totalReviews: number;
    totalScans: number;
    totalRedirects: number;
    monthlyRevenue: number;
    totalRevenue: number;
  };
  trends: Array<{ label: string; scans: number; reviews: number }>;
  expiringSoon: Array<{
    id: string;
    slug: string;
    name: string;
    businessType: string;
    city: string;
    daysRemaining: number;
    endAt: string | null;
  }>;
  activityLogs: ActivityLogItem[];
  integrations: {
    gemini: boolean;
    anthropic: boolean;
    openai: boolean;
    googlePlaces: boolean;
    razorpay: boolean;
    resend: boolean;
    otpWebhook: boolean;
  };
}

interface PlaceSuggestion {
  placeId: string;
  name: string;
  city: string;
  category: string;
  address: string;
  rating: number;
  userRatingCount: number;
  googleReviewLink: string;
}

export default function SuperAdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'shops' | 'subscriptions' | 'activity' | 'settings'
  >('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [shops, setShops] = useState<Shop[]>([]);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'expiring' | 'expired' | 'disabled'
  >('all');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingShop, setEditingShop] = useState<Shop | null>(null);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [paytmStandeeShop, setPaytmStandeeShop] = useState<Shop | null>(null);
  const [paytmStandeeQrUrl, setPaytmStandeeQrUrl] = useState<string>('');
  const [selectedShopForQr, setSelectedShopForQr] = useState<Shop | null>(null);
  const [qrModalUrl, setQrModalUrl] = useState<string>('');
  const [selectedShopForRenew, setSelectedShopForRenew] = useState<Shop | null>(null);
  const [renewMonths, setRenewMonths] = useState<3 | 6 | 8 | 12>(6);
  const [renewFrom, setRenewFrom] = useState<'expiry' | 'today'>('expiry');
  const [renewSubmitting, setRenewSubmitting] = useState(false);

  // Add Shop Form
  const [newShopName, setNewShopName] = useState('');
  const [newBusinessType, setNewBusinessType] = useState('restaurant');
  const [newCity, setNewCity] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newOwnerPhone, setNewOwnerPhone] = useState('');
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [newGoogleLink, setNewGoogleLink] = useState('');
  const [newLanguage, setNewLanguage] = useState<Language>('english');
  const [newPlanMonths, setNewPlanMonths] = useState<0 | 3 | 6 | 8 | 12>(6);
  const [createError, setCreateError] = useState('');
  const [createSubmitting, setCreateSubmitting] = useState(false);

  // Edit Shop Form
  const [editForm, setEditForm] = useState({
    name: '',
    businessType: 'restaurant',
    city: '',
    ownerName: '',
    ownerPhone: '',
    ownerEmail: '',
    googleReviewLink: '',
    defaultLanguage: 'english' as Language,
  });
  const [editError, setEditError] = useState('');
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Google Places Search State
  const [placesQuery, setPlacesQuery] = useState('');
  const [placesSuggestions, setPlacesSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [selectedPlaceInfo, setSelectedPlaceInfo] = useState<PlaceSuggestion | null>(null);

  const refreshData = useCallback(async () => {
    try {
      const [shopsRes, overviewRes] = await Promise.all([
        fetch('/api/shops'),
        fetch('/api/admin/overview'),
      ]);

      if (shopsRes.status === 401 || overviewRes.status === 401) {
        router.push('/admin/login');
        return;
      }

      const [shopsJson, overviewJson] = await Promise.all([
        shopsRes.json(),
        overviewRes.json(),
      ]);

      if (shopsJson?.success && Array.isArray(shopsJson.shops)) {
        setShops(shopsJson.shops);
      }
      if (overviewJson?.success) {
        setOverview(overviewJson);
      }
    } catch (err) {
      console.error('Admin refresh failed:', err);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const handlePlacesSearch = async (val: string) => {
    setPlacesQuery(val);
    if (val.trim().length < 2) {
      setPlacesSuggestions([]);
      return;
    }

    setIsSearchingPlaces(true);
    try {
      const res = await fetch(`/api/places/search?query=${encodeURIComponent(val)}`);
      const data = await res.json();
      if (data?.success && data?.places) {
        setPlacesSuggestions(data.places);
      }
    } catch (e) {
      console.warn('Places search failed:', e);
    } finally {
      setIsSearchingPlaces(false);
    }
  };

  const handleSelectPlace = (place: PlaceSuggestion) => {
    setNewShopName(place.name);
    setNewCity(place.city || 'Mumbai');
    setNewBusinessType(place.category || 'restaurant');
    setNewGoogleLink(place.googleReviewLink);
    setSelectedPlaceInfo(place);
    setPlacesSuggestions([]);
    setPlacesQuery('');
  };

  const handleCreateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    setCreateSubmitting(true);

    try {
      const res = await fetch('/api/shops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newShopName,
          businessType: newBusinessType,
          city: newCity || 'Mumbai',
          ownerName: newOwnerName,
          ownerPhone: newOwnerPhone,
          ownerEmail: newOwnerEmail,
          googleReviewLink: newGoogleLink,
          defaultLanguage: newLanguage,
          planMonths: newPlanMonths,
          placeId: selectedPlaceInfo?.placeId,
          googleRating: selectedPlaceInfo?.rating,
          googleReviewCount: selectedPlaceInfo?.userRatingCount,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.shop) {
        setCreateError(data?.error || 'Could not create shop');
        setCreateSubmitting(false);
        return;
      }

      const createdShop: Shop = data.shop;
      await refreshData();
      setShowAddModal(false);

      const standeeUrl = `${window.location.origin}/r/${createdShop.slug}`;
      const qrData = await generateQrDataUrl(standeeUrl);
      setPaytmStandeeShop(createdShop);
      setPaytmStandeeQrUrl(qrData);

      setNewShopName('');
      setNewCity('');
      setNewOwnerName('');
      setNewOwnerPhone('');
      setNewOwnerEmail('');
      setNewGoogleLink('');
      setSelectedPlaceInfo(null);
    } catch {
      setCreateError('Network error while creating shop');
    } finally {
      setCreateSubmitting(false);
    }
  };

  const openEditModal = (s: Shop) => {
    setEditingShop(s);
    setEditError('');
    setEditForm({
      name: s.name,
      businessType: s.businessType,
      city: s.city || '',
      ownerName: s.ownerName || '',
      ownerPhone: s.ownerPhone,
      ownerEmail: s.ownerEmail || '',
      googleReviewLink: s.googleReviewLink,
      defaultLanguage: s.defaultLanguage || 'english',
    });
  };

  const handleUpdateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingShop) return;
    setEditSubmitting(true);
    setEditError('');

    try {
      const res = await fetch(`/api/shops/${editingShop.slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setEditError(data?.error || 'Could not update shop');
        setEditSubmitting(false);
        return;
      }
      await refreshData();
      setEditingShop(null);
    } catch {
      setEditError('Network error while updating shop');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleOpenPaytmStandee = async (shop: Shop) => {
    setPaytmStandeeShop(shop);
    const url = `${window.location.origin}/r/${shop.slug}`;
    const dataUrl = await generateQrDataUrl(url);
    setPaytmStandeeQrUrl(dataUrl);
  };

  const handleOpenQrModal = async (shop: Shop) => {
    setSelectedShopForQr(shop);
    const url = `${window.location.origin}/r/${shop.slug}`;
    const dataUrl = await generateQrDataUrl(url);
    setQrModalUrl(dataUrl);
  };

  const handleToggleStatus = async (shop: Shop) => {
    const nextStatus = shop.status === 'active' ? 'disabled' : 'active';
    setShops((prev) =>
      prev.map((s) => (s.id === shop.id ? { ...s, status: nextStatus } : s))
    );
    try {
      await fetch(`/api/shops/${shop.slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      await refreshData();
    } catch (e) {
      console.warn('Failed to toggle shop status in DB:', e);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'Shop Name',
      'Owner Name',
      'Owner Phone',
      'Owner Email',
      'City',
      'Slug',
      'Plan (Months)',
      'Days Remaining',
      'Expiry Date',
      'Status',
    ];
    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filteredShops.map((s) => [
      escapeCsv(s.name),
      escapeCsv(s.ownerName || ''),
      escapeCsv(s.ownerPhone),
      escapeCsv(s.ownerEmail || ''),
      escapeCsv(s.city || ''),
      escapeCsv(s.slug),
      s.subscription?.planMonths ?? 0,
      s.subscription?.daysRemaining ?? 0,
      escapeCsv(
        s.subscription?.endAt
          ? new Date(s.subscription.endAt).toLocaleDateString('en-IN')
          : 'N/A'
      ),
      escapeCsv(s.status),
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute(
      'download',
      `qr-review-booster-shops-${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirmRenew = async () => {
    if (!selectedShopForRenew) return;
    setRenewSubmitting(true);
    try {
      const res = await fetch(`/api/shops/${selectedShopForRenew.slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          renewMonths,
          renewFrom,
          status: 'active',
        }),
      });
      if (res.ok) {
        await refreshData();
      }
    } catch (e) {
      console.warn('DB renew error:', e);
    } finally {
      setRenewSubmitting(false);
      setSelectedShopForRenew(null);
    }
  };

  const filteredShops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shops.filter((s) => {
      const days = s.subscription?.daysRemaining ?? 0;
      const isDisabled = s.status === 'disabled';
      const isExp = !isDisabled && (s.isExpired || days <= 0);
      const isSoon = !isDisabled && !isExp && days <= 7;

      if (statusFilter === 'active' && (isDisabled || isExp)) return false;
      if (statusFilter === 'expiring' && !isSoon) return false;
      if (statusFilter === 'expired' && !isExp) return false;
      if (statusFilter === 'disabled' && !isDisabled) return false;

      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.ownerPhone.toLowerCase().includes(q) ||
        (s.ownerName || '').toLowerCase().includes(q) ||
        (s.city || '').toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q)
      );
    });
  }, [shops, searchQuery, statusFilter]);

  const trends = overview?.trends || [];
  const maxTrendVal = Math.max(
    1,
    ...trends.flatMap((t) => [t.scans, t.reviews])
  );
  const buildPolyline = (values: number[]) => {
    if (values.length === 0) return '';
    const xs = [20, 110, 200, 285];
    return values
      .map((v, idx) => {
        const x = xs[idx] ?? idx * 90;
        const y = 108 - Math.round((v / maxTrendVal) * 88);
        return `${x},${y}`;
      })
      .join(' ');
  };

  const tabMeta = {
    dashboard: {
      title: 'Dashboard',
      subtitle: 'Overview of your QR Review Booster platform',
    },
    shops: {
      title: 'Registered Shops',
      subtitle: 'Permanent slugs, live status, and QR review links',
    },
    subscriptions: {
      title: 'Subscription Management',
      subtitle: 'Monitor 3, 6, 8, 12-month plans, expiry alerts, and renewals',
    },
    activity: {
      title: 'Activity Log',
      subtitle: 'Audit trail of shop creation, edits, status changes, and renewals',
    },
    settings: {
      title: 'Platform Settings',
      subtitle: 'Live integration health and configured subscription tiers',
    },
  }[activeTab];

  const SidebarBody = () => (
    <>
      <div>
        <div className="px-1 py-3 mb-4">
          <Logo variant="dark" />
        </div>

        <nav className="space-y-1 text-sm font-semibold">
          <button
            type="button"
            onClick={() => {
              setActiveTab('dashboard');
              setMobileNavOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
              activeTab === 'dashboard'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('shops');
              setMobileNavOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
              activeTab === 'shops'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>Shops</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('subscriptions');
              setMobileNavOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
              activeTab === 'subscriptions'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <CreditCard className="w-4 h-4 text-emerald-400" />
            <span>Subscriptions</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              setShowReminderModal(true);
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 transition-all text-left"
          >
            <Bell className="w-4 h-4 text-amber-400" />
            <span>Expiry Alerts</span>
            {(overview?.kpis.expiringSoonShops ?? 0) > 0 && (
              <span className="ml-auto px-1.5 py-0.5 text-[10px] font-bold bg-amber-500/20 text-amber-300 rounded-md">
                {overview?.kpis.expiringSoonShops}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('activity');
              setMobileNavOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
              activeTab === 'activity'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <ClipboardList className="w-4 h-4 text-purple-400" />
            <span>Activity Log</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('settings');
              setMobileNavOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
              activeTab === 'settings'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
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
            router.push('/admin/login');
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
      <aside className="hidden md:flex w-64 bg-[#1a2232] text-slate-300 flex-col justify-between p-4 flex-shrink-0">
        <SidebarBody />
      </aside>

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
          <div className="flex-1 bg-black/50" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-8 py-4 flex items-center justify-between sticky top-0 z-20">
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
                {tabMeta.title}
              </h1>
              <p className="text-xs text-slate-500 font-medium hidden sm:block">
                {tabMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setShowReminderModal(true)}
              className="p-2 text-slate-500 hover:text-slate-800 relative rounded-xl hover:bg-slate-100 transition-colors"
              title="View Expiry Alerts"
            >
              <Bell className="w-5 h-5 text-amber-500" />
              {(overview?.kpis.expiringSoonShops ?? 0) > 0 && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 absolute top-2 right-2 animate-pulse" />
              )}
            </button>

            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center">
                SA
              </div>
              <span className="text-xs font-bold text-slate-800 hidden sm:inline">Super Admin</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </div>
          </div>
        </header>

        <div className="p-4 sm:p-8 space-y-6">
          {activeTab === 'dashboard' && (
            <>
              {/* Real KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 block mb-1">
                      Total Shops
                    </span>
                    <div className="text-2xl font-black text-slate-900">
                      {loading ? '—' : (overview?.kpis.totalShops ?? shops.length)}
                    </div>
                    <div className="text-[11px] font-bold text-emerald-600 mt-1">
                      {overview?.kpis.activeShops ?? 0} active • {overview?.kpis.expiredShops ?? 0} expired
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Store className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 block mb-1">
                      Total Reviews
                    </span>
                    <div className="text-2xl font-black text-slate-900">
                      {loading ? '—' : (overview?.kpis.totalReviews ?? 0).toLocaleString('en-IN')}
                    </div>
                    <div className="text-[11px] font-bold text-slate-500 mt-1">
                      Generated &amp; copied drafts
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center">
                    <Star className="w-6 h-6 fill-amber-400" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 block mb-1">
                      Total Scans
                    </span>
                    <div className="text-2xl font-black text-slate-900">
                      {loading ? '—' : (overview?.kpis.totalScans ?? 0).toLocaleString('en-IN')}
                    </div>
                    <div className="text-[11px] font-bold text-cyan-700 mt-1">
                      {overview?.kpis.totalRedirects ?? 0} Google redirects
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
                    <QrCode className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 block mb-1">
                      Revenue (This Month)
                    </span>
                    <div className="text-2xl font-black text-slate-900">
                      {loading
                        ? '—'
                        : `₹${(overview?.kpis.monthlyRevenue ?? 0).toLocaleString('en-IN')}`}
                    </div>
                    <div className="text-[11px] font-bold text-emerald-600 mt-1">
                      Total: ₹{(overview?.kpis.totalRevenue ?? 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xl">
                    ₹
                  </div>
                </div>
              </div>

              {/* Middle Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Real Trends Chart */}
                <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-sm text-slate-900">Scan &amp; Review Trends</h3>
                    <div className="flex items-center gap-3 text-xs font-semibold">
                      <div className="flex items-center gap-1.5 text-emerald-600">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        <span>Scans</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-blue-600">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                        <span>Reviews</span>
                      </div>
                    </div>
                  </div>

                  <div className="h-44 w-full relative pt-2">
                    <svg className="w-full h-full" viewBox="0 0 300 120" preserveAspectRatio="none">
                      <line x1="0" y1="20" x2="300" y2="20" stroke="#f1f5f9" strokeWidth="1" />
                      <line x1="0" y1="50" x2="300" y2="50" stroke="#f1f5f9" strokeWidth="1" />
                      <line x1="0" y1="80" x2="300" y2="80" stroke="#f1f5f9" strokeWidth="1" />
                      <line x1="0" y1="110" x2="300" y2="110" stroke="#f1f5f9" strokeWidth="1" />

                      {trends.length > 0 && (
                        <>
                          <polyline
                            fill="none"
                            stroke="#10B981"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={buildPolyline(trends.map((t) => t.scans))}
                          />
                          <polyline
                            fill="none"
                            stroke="#3B82F6"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={buildPolyline(trends.map((t) => t.reviews))}
                          />
                          {trends.map((t, idx) => {
                            const xs = [20, 110, 200, 285];
                            const x = xs[idx] ?? idx * 90;
                            const sy = 108 - Math.round((t.scans / maxTrendVal) * 88);
                            const ry = 108 - Math.round((t.reviews / maxTrendVal) * 88);
                            return (
                              <g key={t.label}>
                                <circle cx={x} cy={sy} r="3.5" fill="#10B981" />
                                <circle cx={x} cy={ry} r="3.5" fill="#3B82F6" />
                              </g>
                            );
                          })}
                        </>
                      )}
                    </svg>

                    <div className="flex justify-between text-[10px] text-slate-400 font-semibold px-2 pt-1">
                      {trends.map((t) => (
                        <span key={t.label}>
                          {t.label} ({t.scans}/{t.reviews})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Real Expiring Soon Panel */}
                <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-sm text-slate-900">Expiring Soon (≤ 7 days)</h3>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusFilter('expiring');
                          setActiveTab('shops');
                        }}
                        className="text-xs font-bold text-emerald-600 hover:text-emerald-700"
                      >
                        View All →
                      </button>
                    </div>

                    {!overview?.expiringSoon?.length ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        No active shops expiring within the next 7 days.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {overview.expiringSoon.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center border border-amber-100 flex-shrink-0">
                                <Coffee className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 truncate">
                                  {item.name}
                                </div>
                                <div className="text-[11px] text-slate-400">{item.city}</div>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200 flex-shrink-0">
                              {item.daysRemaining}d left
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                    Automatic 7-day &amp; 1-day alerts active
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
                  <h3 className="font-bold text-sm text-slate-900 mb-3">Quick Actions</h3>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCreateError('');
                        setShowAddModal(true);
                      }}
                      className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add New Shop</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('shops')}
                      className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all"
                    >
                      <Store className="w-4 h-4 text-slate-500" />
                      <span>View All Shops</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowReminderModal(true)}
                      className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all"
                    >
                      <Bell className="w-4 h-4 text-slate-500" />
                      <span>Send Expiry Alerts</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleExportCSV}
                      className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-xs"
                    >
                      <Download className="w-4 h-4 text-slate-500" />
                      <span>Export CSV Report</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Registered Shops Table (Dashboard & Shops Tab) */}
          {(activeTab === 'dashboard' || activeTab === 'shops') && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Registered Shops &amp; QR Control
                  </h3>
                  <p className="text-xs text-slate-500">
                    Showing {filteredShops.length} of {shops.length} shop(s)
                  </p>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search shop, phone, city, slug..."
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCreateError('');
                      setShowAddModal(true);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Shop</span>
                  </button>
                </div>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'active', label: 'Active' },
                    { id: 'expiring', label: 'Expiring ≤ 7d' },
                    { id: 'expired', label: 'Expired' },
                    { id: 'disabled', label: 'Disabled' },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setStatusFilter(pill.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                      statusFilter === pill.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-y border-slate-100">
                    <tr>
                      <th className="py-3 px-4">Shop Name</th>
                      <th className="py-3 px-4">Owner Mobile</th>
                      <th className="py-3 px-4">Permanent Slug</th>
                      <th className="py-3 px-4">Scans / Reviews</th>
                      <th className="py-3 px-4">Subscription</th>
                      <th className="py-3 px-4">Expiry Date</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredShops.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          No shops match your search or filter.
                        </td>
                      </tr>
                    ) : (
                      filteredShops.map((s) => {
                        const days = s.subscription?.daysRemaining ?? 0;
                        const isExp = s.isExpired || days <= 0;
                        const isSoon = !isExp && days <= 7;

                        return (
                          <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3.5 px-4 font-bold text-slate-900">
                              {s.name}
                              <span className="block text-[11px] font-normal text-slate-400 capitalize">
                                {s.businessType} • {s.city}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-slate-600 font-mono">
                              {s.ownerPhone}
                            </td>

                            <td className="py-3.5 px-4">
                              <Link
                                href={`/r/${s.slug}`}
                                target="_blank"
                                className="font-mono text-emerald-600 hover:underline flex items-center gap-1 font-semibold"
                              >
                                <span>/r/{s.slug}</span>
                                <ArrowUpRight className="w-3 h-3 opacity-70" />
                              </Link>
                            </td>

                            <td className="py-3.5 px-4 text-slate-600 font-semibold">
                              {s.totalScans ?? 0} / {s.totalReviews ?? 0}
                            </td>

                            <td className="py-3.5 px-4">
                              {s.status === 'disabled' ? (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                                  Disabled
                                </span>
                              ) : isExp ? (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200">
                                  Expired
                                </span>
                              ) : isSoon ? (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  {days} days left
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Active ({days}d)
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-slate-600 font-medium">
                              {s.subscription?.endAt
                                ? new Date(s.subscription.endAt).toLocaleDateString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : '-'}
                            </td>

                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(s)}
                                  className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
                                  title="Edit Shop"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleOpenPaytmStandee(s)}
                                  className="px-2.5 py-1 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 font-bold rounded-lg transition-colors text-[11px] flex items-center gap-1 border border-cyan-200"
                                  title="Open Paytm-style Standee"
                                >
                                  <Printer className="w-3.5 h-3.5 text-cyan-700" />
                                  <span>Standee</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleOpenQrModal(s)}
                                  className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
                                  title="QR Code"
                                >
                                  <QrCode className="w-4 h-4" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenewFrom(isExp ? 'today' : 'expiry');
                                    setSelectedShopForRenew(s);
                                  }}
                                  className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-lg transition-colors text-[11px]"
                                >
                                  Renew
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleToggleStatus(s)}
                                  className={`p-1.5 rounded-lg transition-colors ${
                                    s.status === 'active'
                                      ? 'text-slate-400 hover:text-rose-600'
                                      : 'text-emerald-600 bg-emerald-50'
                                  }`}
                                  title={s.status === 'active' ? 'Disable' : 'Enable'}
                                >
                                  <Power className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Subscriptions Tab */}
          {activeTab === 'subscriptions' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 block mb-1">
                      Active Plans
                    </span>
                    <div className="text-2xl font-black text-slate-900">
                      {overview?.kpis.activeShops ?? 0}
                    </div>
                    <span className="text-[11px] font-bold text-emerald-600 mt-1 block">
                      Live &amp; Running
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 block mb-1">
                      Expiring Soon (≤ 7d)
                    </span>
                    <div className="text-2xl font-black text-amber-600">
                      {overview?.kpis.expiringSoonShops ?? 0}
                    </div>
                    <span className="text-[11px] font-bold text-amber-600 mt-1 block">
                      Needs Alert
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 block mb-1">
                      Expired Subscriptions
                    </span>
                    <div className="text-2xl font-black text-rose-600">
                      {overview?.kpis.expiredShops ?? 0}
                    </div>
                    <span className="text-[11px] font-bold text-rose-500 mt-1 block">
                      Renewal Required
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                    <Power className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 block mb-1">
                      Total Plan Value
                    </span>
                    <div className="text-2xl font-black text-slate-900">
                      ₹
                      {shops
                        .reduce((sum, s) => sum + (s.subscription?.amount ?? 0), 0)
                        .toLocaleString('en-IN')}
                    </div>
                    <span className="text-[11px] font-bold text-emerald-600 mt-1 block">
                      Active &amp; Trial Tiers
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <IndianRupee className="w-6 h-6" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Business Plan Durations &amp; Renewals
                    </h3>
                    <p className="text-xs text-slate-500">
                      Track client subscriptions with 1-click WhatsApp reminder &amp; renewal
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReminderModal(true)}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                    >
                      <Bell className="w-4 h-4" />
                      <span>Expiry Alerts</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCSV}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-y border-slate-100">
                      <tr>
                        <th className="py-3 px-4">Business &amp; City</th>
                        <th className="py-3 px-4">Owner &amp; Phone</th>
                        <th className="py-3 px-4">Duration Plan</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">Expiry Date</th>
                        <th className="py-3 px-4">Status / Days Left</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {shops.map((s) => {
                        const days = s.subscription?.daysRemaining ?? 0;
                        const isExp = s.isExpired || days <= 0;
                        const isSoon = !isExp && days <= 7;
                        const planMonths = s.subscription?.planMonths ?? 0;
                        const amount = s.subscription?.amount ?? 0;

                        const waText = encodeURIComponent(
                          `Hello ${s.ownerName || 'Business Owner'}, reminder from QR Review Booster: Your subscription for "${s.name}" ${
                            isExp ? 'has expired' : `expires in ${days} day(s)`
                          }. Renew to keep your QR active.`
                        );

                        return (
                          <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3.5 px-4 font-bold text-slate-900">
                              {s.name}
                              <span className="block text-[11px] font-normal text-slate-400 capitalize">
                                {s.businessType} • {s.city}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-semibold text-slate-800 block">
                                {s.ownerName || 'Owner'}
                              </span>
                              <span className="font-mono text-slate-500 text-[11px]">
                                {s.ownerPhone}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-blue-50 text-blue-700 border border-blue-200 inline-block">
                                {s.subscription?.isTrial ? '14d Trial' : `${planMonths} Months`}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-bold text-slate-900">
                              ₹{amount.toLocaleString('en-IN')}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 font-medium">
                              {s.subscription?.endAt
                                ? new Date(s.subscription.endAt).toLocaleDateString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : '-'}
                            </td>
                            <td className="py-3.5 px-4">
                              {s.status === 'disabled' ? (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                                  Disabled
                                </span>
                              ) : isExp ? (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200">
                                  Expired
                                </span>
                              ) : isSoon ? (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
                                  {days} days left
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Active ({days}d)
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <a
                                  href={`https://api.whatsapp.com/send?phone=${s.ownerPhone.replace(/\D/g, '')}&text=${waText}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-lg text-[11px] flex items-center gap-1 transition-colors"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>WhatsApp</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenewFrom(isExp ? 'today' : 'expiry');
                                    setSelectedShopForRenew(s);
                                  }}
                                  className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg text-[11px] flex items-center gap-1 transition-colors"
                                >
                                  <RefreshCw className="w-3 h-3" />
                                  <span>Renew</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Activity Log Tab */}
          {activeTab === 'activity' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Admin Activity Log</h3>
                  <p className="text-xs text-slate-500">
                    Real-time audit trail of shop, subscription, and alert events
                  </p>
                </div>
                <button
                  type="button"
                  onClick={refreshData}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
              </div>

              {!overview?.activityLogs?.length ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No activity events logged yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {overview.activityLogs.map((log) => (
                    <div key={log.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center flex-shrink-0">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">
                            {log.action.replace(/_/g, ' ')}
                          </div>
                          <p className="text-slate-600">{log.details || 'Action recorded'}</p>
                          <span className="text-[11px] text-slate-400">
                            Actor: {log.actorEmail || 'system'}
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Settings & Integrations Health Tab */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      System APIs &amp; Integrations Health
                    </h3>
                    <p className="text-xs text-slate-500">
                      Live environment configuration status (server-side checks)
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Database Connected
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    {
                      name: 'AI Review Providers',
                      configured:
                        overview?.integrations.gemini ||
                        overview?.integrations.anthropic ||
                        overview?.integrations.openai,
                      detail: [
                        overview?.integrations.gemini ? 'Gemini' : null,
                        overview?.integrations.anthropic ? 'Claude' : null,
                        overview?.integrations.openai ? 'OpenAI' : null,
                      ]
                        .filter(Boolean)
                        .join(', ') || 'Template fallback active (no LLM key set)',
                    },
                    {
                      name: 'Google Places API (New)',
                      configured: overview?.integrations.googlePlaces,
                      detail: overview?.integrations.googlePlaces
                        ? 'Live places:searchText enabled'
                        : 'Demo Indian places autocomplete fallback active',
                    },
                    {
                      name: 'Razorpay Payment Gateway',
                      configured: overview?.integrations.razorpay,
                      detail: overview?.integrations.razorpay
                        ? 'Live / Test Razorpay Checkout & HMAC webhook verified'
                        : 'Dev simulated checkout active (set RAZORPAY_KEY_ID & SECRET for prod)',
                    },
                    {
                      name: 'Email & OTP Alerts (Resend / Webhook)',
                      configured:
                        overview?.integrations.resend || overview?.integrations.otpWebhook,
                      detail: `Resend: ${
                        overview?.integrations.resend ? 'Configured' : 'Not set'
                      } • OTP SMS Webhook: ${
                        overview?.integrations.otpWebhook ? 'Configured' : 'Dev hint mode'
                      }`,
                    },
                  ].map((item) => (
                    <div
                      key={item.name}
                      className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{item.name}</span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              item.configured
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {item.configured ? 'Configured' : 'Fallback Mode'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">{item.detail}</p>
                      </div>
                      {item.configured ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-amber-500 mt-1 flex-shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Configured Subscription Durations
                  </h3>
                  <p className="text-xs text-slate-500">
                    Official durations offered to shop owners across India
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 rounded-2xl border-2 border-slate-200 bg-white">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Quarterly
                    </span>
                    <h4 className="text-lg font-black text-slate-900 mt-1">3 Months</h4>
                    <div className="text-2xl font-black text-emerald-600 my-2">₹2,699</div>
                    <p className="text-[11px] text-slate-400">Best for small trials and food stalls</p>
                  </div>

                  <div className="p-4 rounded-2xl border-2 border-emerald-500 bg-emerald-50/20 relative">
                    <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                      Popular
                    </span>
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Semi-Annual
                    </span>
                    <h4 className="text-lg font-black text-slate-900 mt-1">6 Months</h4>
                    <div className="text-2xl font-black text-emerald-600 my-2">₹4,999</div>
                    <p className="text-[11px] text-slate-400">Recommended for cafes, salons, &amp; clinics</p>
                  </div>

                  <div className="p-4 rounded-2xl border-2 border-slate-200 bg-white">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Extended
                    </span>
                    <h4 className="text-lg font-black text-slate-900 mt-1">8 Months</h4>
                    <div className="text-2xl font-black text-emerald-600 my-2">₹6,499</div>
                    <p className="text-[11px] text-slate-400">Ideal for high-traffic restaurants &amp; gyms</p>
                  </div>

                  <div className="p-4 rounded-2xl border-2 border-purple-500 bg-purple-50/20 relative">
                    <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-600 text-white">
                      Best Value
                    </span>
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Annual
                    </span>
                    <h4 className="text-lg font-black text-slate-900 mt-1">12 Months</h4>
                    <div className="text-2xl font-black text-purple-600 my-2">₹8,999</div>
                    <p className="text-[11px] text-slate-400">Complete year with acrylic standee</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Add New Shop Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <h3 className="font-extrabold text-base text-slate-900 mb-1">Add New Shop</h3>
            <p className="text-xs text-slate-500 mb-3">
              Permanent QR and slug will be generated automatically
            </p>

            {/* Places Auto-Fill */}
            <div className="mb-3.5 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/90 rounded-2xl p-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-blue-900 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" />
                  <span>Google Maps Auto-Fill</span>
                </span>
                <span className="text-[9px] text-blue-600 font-bold bg-white px-2 py-0.5 rounded-full border border-blue-200">
                  Places Search
                </span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={placesQuery}
                  onChange={(e) => handlePlacesSearch(e.target.value)}
                  placeholder="Search Hotel, Cafe, Restaurant..."
                  className="w-full pl-8 pr-3 py-2 bg-white border border-blue-200 rounded-xl text-xs outline-none focus:border-blue-500 font-medium placeholder:text-slate-400"
                />
                {isSearchingPlaces && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-blue-600 font-bold animate-pulse">
                    Searching...
                  </div>
                )}
              </div>

              {placesSuggestions.length > 0 && (
                <div className="mt-2 bg-white border border-blue-200 rounded-xl shadow-lg overflow-hidden max-h-48 overflow-y-auto divide-y divide-slate-100">
                  {placesSuggestions.map((p) => (
                    <button
                      key={p.placeId}
                      type="button"
                      onClick={() => handleSelectPlace(p)}
                      className="w-full p-2.5 text-left hover:bg-blue-50 transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-900 truncate">{p.name}</div>
                        <div className="text-[10px] text-slate-500 truncate">{p.address}</div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-[11px] font-bold text-amber-500 flex items-center gap-0.5 justify-end">
                          <span>{p.rating}</span>
                          <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                        </div>
                        <span className="text-[9px] text-emerald-600 font-bold block">
                          Tap to fill
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {selectedPlaceInfo && (
                <div className="mt-2 p-2 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs text-emerald-900 font-bold">
                  <div className="flex items-center gap-1.5 truncate">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span className="truncate">
                      Connected: {selectedPlaceInfo.name} ({selectedPlaceInfo.rating} ★)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPlaceInfo(null)}
                    className="text-slate-400 hover:text-slate-600 text-xs ml-2"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            {createError && (
              <div className="mb-3 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateShop} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Shop Name *</label>
                <input
                  type="text"
                  required
                  value={newShopName}
                  onChange={(e) => setNewShopName(e.target.value)}
                  placeholder="e.g. Rama's Restaurant"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={newBusinessType}
                    onChange={(e) => setNewBusinessType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  >
                    {businessConfig.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    placeholder="Mumbai"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Owner Name</label>
                  <input
                    type="text"
                    value={newOwnerName}
                    onChange={(e) => setNewOwnerName(e.target.value)}
                    placeholder="Rahul Sharma"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Owner Phone *</label>
                  <input
                    type="tel"
                    required
                    value={newOwnerPhone}
                    onChange={(e) => setNewOwnerPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Owner Email
                  </label>
                  <input
                    type="email"
                    value={newOwnerEmail}
                    onChange={(e) => setNewOwnerEmail(e.target.value)}
                    placeholder="owner@shop.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Language</label>
                  <select
                    value={newLanguage}
                    onChange={(e) => setNewLanguage(e.target.value as Language)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  >
                    <option value="english">English</option>
                    <option value="hinglish">Hinglish</option>
                    <option value="hindi">Hindi</option>
                    <option value="marathi">Marathi</option>
                    <option value="gujarati">Gujarati</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Google Review Link
                </label>
                <input
                  type="url"
                  value={newGoogleLink}
                  onChange={(e) => setNewGoogleLink(e.target.value)}
                  placeholder="https://search.google.com/local/writereview?placeid=..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Subscription Plan
                </label>
                <select
                  value={newPlanMonths}
                  onChange={(e) => setNewPlanMonths(Number(e.target.value) as 0 | 3 | 6 | 8 | 12)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                >
                  <option value={0}>14-Day Free Trial (₹0)</option>
                  <option value={3}>3 Months (₹2,699)</option>
                  <option value={6}>6 Months (₹4,999)</option>
                  <option value={8}>8 Months (₹6,499)</option>
                  <option value={12}>12 Months (₹8,999)</option>
                </select>
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  disabled={createSubmitting}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  {createSubmitting ? 'Creating...' : 'Save & Generate QR'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Shop Modal */}
      {editingShop && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <h3 className="font-extrabold text-base text-slate-900 mb-1">Edit Shop</h3>
            <p className="text-xs text-slate-500 mb-3">
              Permanent slug <code className="font-mono text-emerald-700">/r/{editingShop.slug}</code> is locked and never changes.
            </p>

            {editError && (
              <div className="mb-3 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700">
                {editError}
              </div>
            )}

            <form onSubmit={handleUpdateShop} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Shop Name *</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={editForm.businessType}
                    onChange={(e) => setEditForm({ ...editForm, businessType: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  >
                    {businessConfig.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={editForm.city}
                    onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Owner Name</label>
                  <input
                    type="text"
                    value={editForm.ownerName}
                    onChange={(e) => setEditForm({ ...editForm, ownerName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Owner Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={editForm.ownerPhone}
                    onChange={(e) => setEditForm({ ...editForm, ownerPhone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Owner Email
                  </label>
                  <input
                    type="email"
                    value={editForm.ownerEmail}
                    onChange={(e) => setEditForm({ ...editForm, ownerEmail: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Language</label>
                  <select
                    value={editForm.defaultLanguage}
                    onChange={(e) =>
                      setEditForm({ ...editForm, defaultLanguage: e.target.value as Language })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  >
                    <option value="english">English</option>
                    <option value="hinglish">Hinglish</option>
                    <option value="hindi">Hindi</option>
                    <option value="marathi">Marathi</option>
                    <option value="gujarati">Gujarati</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Google Review Link *
                </label>
                <input
                  type="url"
                  required
                  value={editForm.googleReviewLink}
                  onChange={(e) => setEditForm({ ...editForm, googleReviewLink: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none font-mono"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  {editSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingShop(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR Standee Modal */}
      {selectedShopForQr && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-center shadow-2xl relative">
            <h3 className="font-extrabold text-base text-slate-900 mb-1">Official Review Standee</h3>
            <p className="text-xs text-slate-500 mb-4">
              Professional tabletop scanner card for {selectedShopForQr.name}
            </p>

            <div className="bg-gradient-to-b from-slate-50 via-white to-slate-50 p-5 rounded-2xl border-2 border-slate-200/90 shadow-md mb-4 text-center">
              <h2 className="text-base font-black text-slate-900 tracking-tight leading-tight">
                {selectedShopForQr.name}
              </h2>

              <div className="mt-1.5 mb-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-800">
                <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                </svg>
                <span>{(selectedShopForQr.googleRating || 4.9).toFixed(1)}</span>
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <span className="text-[10px] text-slate-500 font-normal">Google Reviews</span>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-slate-200/90 shadow-inner inline-block mx-auto mb-2.5">
                {qrModalUrl ? (
                  <img src={qrModalUrl} alt="Scanner QR" className="w-40 h-40 mx-auto object-contain" />
                ) : (
                  <div className="w-40 h-40 bg-slate-100 rounded-xl animate-pulse" />
                )}
              </div>

              <div className="text-xs font-black tracking-wider text-slate-800">SCAN TO REVIEW</div>
              <div className="text-[11px] text-slate-400 font-medium">
                Takes only 10 seconds • AI Review Assist
              </div>
              <div className="text-[10px] font-mono text-emerald-600 mt-1.5 font-bold">
                /r/{selectedShopForQr.slug}
              </div>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const a = document.createElement('a');
                    a.href = qrModalUrl;
                    a.download = `${selectedShopForQr.slug}-scanner.png`;
                    a.click();
                  }}
                  className="py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Standee</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSelectedShopForQr(null)}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedShopForQr && (
        <div
          id="printable-standee"
          className="hidden print:block text-center bg-white p-8 rounded-3xl border-2 border-slate-300"
        >
          <div className="text-2xl font-black text-slate-900 tracking-tight mb-2">
            {selectedShopForQr.name}
          </div>
          <div className="bg-white p-4 rounded-2xl border-2 border-slate-900 inline-block mx-auto mb-4">
            {qrModalUrl && (
              <img src={qrModalUrl} alt="Scanner QR" className="w-64 h-64 mx-auto object-contain" />
            )}
          </div>
          <div className="text-lg font-black tracking-widest text-slate-900 mt-2">
            SCAN &amp; GIVE YOUR REVIEW
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Scan with any camera app • Takes only 10 seconds
          </div>
        </div>
      )}

      {/* Renew Modal */}
      {selectedShopForRenew && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl text-center">
            <h3 className="font-extrabold text-base text-slate-900 mb-1">Renew Subscription</h3>
            <p className="text-xs text-slate-500 mb-4">{selectedShopForRenew.name}</p>

            <div className="grid grid-cols-2 gap-2 mb-4">
              {[
                { m: 3, p: '₹2,699' },
                { m: 6, p: '₹4,999' },
                { m: 8, p: '₹6,499' },
                { m: 12, p: '₹8,999' },
              ].map((p) => (
                <button
                  key={p.m}
                  type="button"
                  onClick={() => setRenewMonths(p.m as 3 | 6 | 8 | 12)}
                  className={`p-3 rounded-xl border text-center transition-all ${
                    renewMonths === p.m
                      ? 'bg-emerald-600 text-white font-bold border-emerald-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <div className="text-xs">{p.m} Months</div>
                  <div className="text-sm font-bold">{p.p}</div>
                </button>
              ))}
            </div>

            <div className="mb-4 text-left bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5 text-xs">
              <div className="font-bold text-slate-700">Renewal Start Date:</div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="renewFrom"
                  checked={renewFrom === 'expiry'}
                  onChange={() => setRenewFrom('expiry')}
                />
                <span>Extend from existing expiry (if still active)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="renewFrom"
                  checked={renewFrom === 'today'}
                  onChange={() => setRenewFrom('today')}
                />
                <span>Start fresh from today</span>
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={renewSubmitting}
                onClick={handleConfirmRenew}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl"
              >
                {renewSubmitting ? 'Renewing...' : 'Confirm Renewal'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedShopForRenew(null)}
                className="px-4 py-2.5 bg-slate-100 text-slate-600 font-bold text-xs rounded-xl"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {paytmStandeeShop && (
        <PaytmStandeeModal
          isOpen={!!paytmStandeeShop}
          onClose={() => setPaytmStandeeShop(null)}
          shopName={paytmStandeeShop.name}
          category={paytmStandeeShop.businessType}
          city={paytmStandeeShop.city}
          slug={paytmStandeeShop.slug}
          qrUrl={paytmStandeeQrUrl}
          rating={paytmStandeeShop.googleRating || 4.9}
          totalReviews={
            paytmStandeeShop.googleReviewCount
              ? `${paytmStandeeShop.googleReviewCount.toLocaleString('en-IN')}+`
              : 'Reviews'
          }
        />
      )}

      <ReminderModal
        isOpen={showReminderModal}
        onClose={() => {
          setShowReminderModal(false);
          refreshData();
        }}
      />
    </div>
  );
}
